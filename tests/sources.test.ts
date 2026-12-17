import { DatabaseSync } from "node:sqlite";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { bind_methods, open_store } from "../src/shared/store.ts";

beforeEach(() => {
  // No store answers; an import that asks fails as it would offline.
  vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 404 })));
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function open_methods() {
  const database = new DatabaseSync(":memory:");
  open_store(database);
  return { database, store: bind_methods(() => database, () => undefined) };
}

describe("the sources", () => {
  it("lists the stores that are on, each with whether it can import and imports automatically", async () => {
    const { store } = open_methods();
    store.set_setting("plugins", { "x-games.itchio": { settings: { auto_import: true } }, "x-games.epic": { enabled: false } });
    expect(await store.list_sources()).toEqual([
      { id: "steam", plugin_id: "x-games.steam", label: "Steam", ready: false, imports_automatically: false },
      { id: "itchio", plugin_id: "x-games.itchio", label: "itch.io", ready: false, imports_automatically: true },
    ]);
    await expect(store.run_source_import("epic")).rejects.toThrow("No source named epic is on.");
  });
});

describe("automatic imports", () => {
  it("run only the sources set to, once the hours have passed, and record a failure as a run", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-12T12:00:00Z"));
    const { store } = open_methods();
    expect(await store.run_due_imports()).toBeNull();

    store.set_setting("plugins", { "x-games.itchio": { settings: { auto_import: true } } });
    const run = await store.run_due_imports();
    expect(run).toEqual({ ran_at: "2026-11-12T12:00:00.000Z", result: "itch.io: Set an itch.io API key in itch.io's dialog under Settings → Games first." });

    vi.setSystemTime(new Date("2026-11-12T17:00:00Z"));
    expect(await store.run_due_imports()).toBeNull();
    vi.setSystemTime(new Date("2026-11-12T18:00:00Z"));
    expect(await store.run_due_imports()).not.toBeNull();
  });
});
