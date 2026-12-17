import { DatabaseSync } from "node:sqlite";

import { describe, expect, it } from "vitest";

import { bind_methods, open_store, sync_engine } from "../src/shared/store.ts";
import { seed_games } from "./games_sample.ts";

const hades = "steam:1145360";

function open_methods() {
  const database = new DatabaseSync(":memory:");
  open_store(database);
  return { database, store: bind_methods(() => database, () => undefined) };
}

describe("history", () => {
  it("keeps a version of a game for every change, its collections included, and brings a removed one back whole", () => {
    const { database, store } = open_methods();
    seed_games(database);
    store.set_game_status(hades, "finished");

    const versions = store.list_item_history("game", hades);
    expect(versions.map((version) => version.change)).toEqual(["edited", "created"]);
    expect(versions[0]).toMatchObject({ kind: "game", kind_label: "Game", item_name: "Hades", summary: "finished", origin: "here" });

    store.remove_game(hades);
    expect(store.get_game(hades)).toBeNull();
    const removed = store.list_recent_changes(10).find((change) => change.item_id === hades)!;
    expect(removed.change).toBe("deleted");

    store.restore_item_version("game", removed.id);
    const back = store.get_game(hades)!;
    expect(back.status).toBe("finished");
    expect(back.playtime_minutes).toBe(300);
    expect(back.collection_ids).toHaveLength(1);
    expect(store.list_item_history("game", hades)[0]!.change).toBe("restored");
  });

  it("syncs the versions, and records a change only on the device that made it", () => {
    const phone = open_methods();
    const desktop = open_methods();
    const couch = phone.store.save_game_collection({ name: "Couch co-op" });

    sync_engine.apply_changes(desktop.database, sync_engine.collect_changes_since(phone.database, 0, "").changes);
    expect(desktop.store.list_item_history("game_collection", couch).map((version) => [version.change, version.origin])).toEqual([["created", "elsewhere"]]);

    desktop.store.save_game_collection({ name: "Puzzles" });
    expect(desktop.store.list_item_history("game_collection", couch)).toHaveLength(1);
  });

  it("moves the days an older version kept under history.keep_days to the base's history_days, once", () => {
    const { database } = open_methods();
    database.prepare("INSERT INTO settings (key, value) VALUES ('history.keep_days', '30')").run();

    open_store(database);
    const store = bind_methods(() => database, () => undefined);

    expect(store.get_settings()).toMatchObject({ history_days: 30 });
    expect(database.prepare("SELECT 1 FROM settings WHERE key = 'history.keep_days'").get()).toBeUndefined();
  });
});
