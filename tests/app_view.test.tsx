// @vitest-environment jsdom
import "@x-tech-laboratories/x-app/web/react/test_stubs";
import { DatabaseSync } from "node:sqlite";

import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Client } from "@x-tech-laboratories/x-app/electron/bridge";

import { bind_methods, open_store, type MediaMethods } from "../src/shared/store.ts";
import { set_page_api } from "../src/web/api.ts";
import { App } from "./games_pages.tsx";
import { forget_page_plugins } from "../src/web/plugins.tsx";
import { seed_games } from "./games_sample.ts";

// The page's calls answered by a real store on a throwaway database, as the desktop app would, which needs no sign-in.
function fake_page(seed: (database: DatabaseSync) => void = () => undefined): MediaMethods {
  const database = new DatabaseSync(":memory:");
  open_store(database);
  seed(database);
  const methods = bind_methods(() => database, () => undefined);
  const calls = Object.fromEntries(Object.entries(methods).map(([name, call]) => [name, async (...args: unknown[]) => (call as (...args: unknown[]) => unknown)(...args)]));
  set_page_api({ host: "desktop", calls: calls as unknown as Client<MediaMethods>, device: null, backups: null, file_src: async () => "", on_change: () => () => undefined });
  return methods;
}

function go(hash: string) {
  act(() => {
    window.location.hash = hash;
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 10, 10, 12, 0));
  window.localStorage.clear();
  window.location.hash = "";
});

afterEach(() => {
  cleanup();
  forget_page_plugins();
  vi.useRealTimers();
});

describe("sidebar", () => {
  it("opens on the library, lists Games and History, and marks the one shown", async () => {
    fake_page();
    render(<App />);

    expect(await screen.findByRole("heading", { level: 1, name: "Games" })).toBeTruthy();
    const sidebar = screen.getByRole("navigation", { name: "Main" });
    const links = [...sidebar.querySelectorAll(".sidebar-links a")];
    expect(links.map((link) => link.textContent)).toEqual(["Games", "History"]);
    expect(links[0]!.getAttribute("aria-current")).toBe("page");
    expect(screen.getByLabelText("Search your games and the catalogues, or paste a link")).toBeTruthy();

    go("#/history");
    expect(await screen.findByRole("heading", { level: 1, name: "History" })).toBeTruthy();
    expect(links[1]!.getAttribute("aria-current")).toBe("page");
  });
});

describe("search", () => {
  it("opens the results from the top bar and shows the library's matches", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 404 })));
    fake_page(seed_games);
    render(<App />);

    const box = await screen.findByLabelText("Search your games and the catalogues, or paste a link");
    fireEvent.change(box, { target: { value: "hades" } });
    fireEvent.keyDown(box, { key: "Enter" });
    expect(window.location.hash).toBe("#/games/search/hades");
    go("#/games/search/hades");

    expect(await screen.findByRole("heading", { level: 1, name: "Search" })).toBeTruthy();
    const mine = screen.getByRole("heading", { name: "In your library" }).closest("section")!;
    expect(await within(mine).findByRole("link", { name: "Hades" })).toBeTruthy();
    expect(within(mine).queryByRole("link", { name: "Portal 2" })).toBeNull();
    expect(screen.getByRole("heading", { name: "From the catalogues" })).toBeTruthy();
    vi.unstubAllGlobals();
  });
});

describe("library table", () => {
  it("shows the games as table rows once Table is picked, and keeps the choice", async () => {
    fake_page(seed_games);
    render(<App />);
    go("#/games/library");

    fireEvent.click(await screen.findByRole("radio", { name: "Table" }));
    const table = await screen.findByRole("table", { name: "Games" });
    const row = within(table).getAllByRole("row").find((each) => each.textContent?.includes("Portal 2"))!;
    expect(row.textContent).toContain("Finished");
    expect(within(row).getByRole("link", { name: "Portal 2" }).getAttribute("href")).toBe("#/games/game/rawg%3Aportal-2");
    expect(window.localStorage.getItem("x-games-games-layout")).toContain("table");
  });
});

describe("game page", () => {
  it("shows a game's status and changes it", async () => {
    const store = fake_page(seed_games);
    render(<App />);
    go("#/games/game/rawg%3Aouter-wilds");

    expect(await screen.findByRole("heading", { level: 1, name: "Outer Wilds" })).toBeTruthy();
    const status = screen.getByRole("radiogroup", { name: "Status" });
    expect(within(status).getByRole("radio", { name: "Backlog" }).getAttribute("aria-checked")).toBe("true");
    fireEvent.click(within(status).getByRole("radio", { name: "Wishlist" }));
    await waitFor(() => expect(store.get_game("rawg:outer-wilds")!.status).toBe("wishlist"));
  });
});

describe("plugins in settings", () => {
  it("opens each plugin's own dialog, with its panel only while it is on", async () => {
    const store = fake_page();
    render(<App />);
    go("#/settings");

    fireEvent.click(await screen.findByRole("button", { name: "Open Epic Games Store" }));
    const epic = screen.getByRole("dialog", { name: "Epic Games Store" });
    expect(await within(epic).findByLabelText("Epic sign-in code")).toBeTruthy();

    cleanup();
    forget_page_plugins();
    store.set_setting("plugins", { "x-games.epic": { enabled: false } });
    render(<App />);
    go("#/settings");
    fireEvent.click(await screen.findByRole("button", { name: "Open Epic Games Store" }));
    const off = screen.getByRole("dialog", { name: "Epic Games Store" });
    expect(within(off).getByText("Turn Epic Games Store on to use it.")).toBeTruthy();
    expect(within(off).queryByLabelText("Epic sign-in code")).toBeNull();
  });
});

describe("history page", () => {
  it("lists the latest changes and brings a removed game back", async () => {
    const store = fake_page(seed_games);
    store.remove_game("rawg:outer-wilds");
    render(<App />);
    go("#/history");

    const row = (await screen.findAllByRole("row")).find((each) => each.textContent?.includes("Deleted"))!;
    expect(row.textContent).toContain("Outer Wilds");
    fireEvent.click(within(row).getByRole("button", { name: "Bring back" }));
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Bring back" }));
    await waitFor(() => expect(store.get_game("rawg:outer-wilds")?.title).toBe("Outer Wilds"));
  });
});
