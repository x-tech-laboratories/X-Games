// @vitest-environment jsdom
import "@x-tech-laboratories/x-app/web/react/test_stubs";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { Client } from "@x-tech-laboratories/x-app/electron/bridge";

import { method_names, setting_defaults, type MediaMethods } from "../src/shared/store.ts";
import { set_page_api } from "../src/web/api.ts";
import { SettingsView } from "./games_pages.tsx";
import { forget_page_plugins } from "../src/web/plugins.tsx";

// A server with no plugins folder has no list of its plugins.
beforeEach(() => vi.stubGlobal("fetch", vi.fn(async () => new Response("not found", { status: 404 }))));

afterEach(() => {
  cleanup();
  forget_page_plugins();
  vi.unstubAllGlobals();
});

function fake_calls(saved: Record<string, unknown>): Client<MediaMethods> {
  return {
    // Every call but the ones a test needs fails, as a page with no data behind it would.
    ...Object.fromEntries(method_names.map((name) => [name, vi.fn(async () => Promise.reject(new Error(`no ${name} here`)))])),
    get_settings: vi.fn(async () => ({ ...setting_defaults, ...saved })),
    list_games: vi.fn(async () => ({ games: [], collections: [], statuses: [] })),
    set_setting: vi.fn(async (key: string, value: unknown) => {
      saved[key] = value;
    }),
  } as unknown as Client<MediaMethods>;
}

describe("settings", () => {
  it("lists the server's folder plugins under Plugins, saying when there are none", async () => {
    set_page_api({ host: "web", calls: fake_calls({}), device: null, backups: null, file_src: async () => "", plugin_base: "api/plugins/", on_change: () => () => undefined });
    render(<SettingsView />);

    expect(await screen.findByText(/No plugins installed/)).toBeTruthy();
    expect(screen.getByText(/plugins folder beside the server's database/)).toBeTruthy();
    expect(vi.mocked(fetch).mock.calls.map(([url]) => String(url))).toContainEqual(expect.stringContaining("api/plugins/index.json"));
  });

  it("shows the games' settings with their saved values and saves a change", async () => {
    const calls = fake_calls({ "games.grid_size": "small" });
    set_page_api({ host: "web", calls, device: null, backups: null, file_src: async () => "", on_change: () => () => undefined });
    render(<SettingsView />);

    await screen.findAllByRole("radiogroup", { name: "Grid size" });
    const size = within(document.getElementById("settings-games-view")!).getByRole("radiogroup", { name: "Grid size" });
    expect(within(size).getByRole("radio", { name: "Small" }).getAttribute("aria-checked")).toBe("true");
    fireEvent.click(within(size).getByRole("radio", { name: "Large" }));
    await waitFor(() => expect(calls.set_setting).toHaveBeenCalledWith("games.grid_size", "large"));

    const rawg_row = (await screen.findByRole("button", { name: "Open RAWG" })).closest(".setting-row") as HTMLElement;
    expect(within(rawg_row).getByText("No key")).toBeTruthy();
    fireEvent.click(within(rawg_row).getByRole("button", { name: "Open RAWG" }));
    const dialog = screen.getByRole("dialog", { name: "RAWG" });
    const key = within(dialog).getByPlaceholderText("Paste your key") as HTMLInputElement;
    expect(key.type).toBe("password");
    fireEvent.change(key, { target: { value: "a-key" } });
    fireEvent.blur(key);
    await waitFor(() => expect(calls.set_setting).toHaveBeenCalledWith("plugins", expect.objectContaining({ "x-games.rawg": expect.objectContaining({ settings: { api_key: "a-key" } }) })));
    expect(screen.queryByText("Sync")).toBeNull();

    fireEvent.click(within(dialog).getByRole("button", { name: "Done" }));
    expect(screen.queryByRole("dialog", { name: "RAWG" })).toBeNull();
  });
});
