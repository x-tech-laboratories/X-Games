import { DatabaseSync } from "node:sqlite";

import { describe, expect, it } from "vitest";

import { bind_methods, open_store, sync_engine } from "../src/shared/store.ts";
import { seed_games } from "./games_sample.ts";

function open_device(): DatabaseSync {
  const database = new DatabaseSync(":memory:");
  open_store(database);
  return database;
}

// Sends one device's changes to another, as an exchange between two paired devices does.
function push(from: DatabaseSync, to: DatabaseSync): void {
  sync_engine.apply_changes(to, sync_engine.collect_changes_since(from, 0, "").changes);
}

const portal = "rawg:portal-2";
const hades = "steam:1145360";

describe("sync between devices", () => {
  it("carries games and collections, and a game both devices added stays one", () => {
    const phone = open_device();
    const desktop = open_device();
    const on_phone = bind_methods(() => phone, () => undefined);
    const on_desktop = bind_methods(() => desktop, () => undefined);

    seed_games(phone);
    seed_games(desktop);
    on_phone.set_game_status(hades, "finished");
    on_desktop.set_game_rating(portal, 10);
    push(phone, desktop);
    push(desktop, phone);

    for (const store of [on_phone, on_desktop]) {
      const library = store.list_games();
      expect(library.games.map((game) => game.id).sort()).toEqual(["rawg:outer-wilds", portal, hades]);
      expect(store.get_game(hades)!.status).toBe("finished");
      expect(store.get_game(portal)!.rating).toBe(10);
      expect(store.get_game(portal)!.collection_ids).toHaveLength(2);
    }
  });

  it("keeps the ids two devices gave one game from different catalogues", () => {
    const phone = open_device();
    const desktop = open_device();
    seed_games(phone);
    push(phone, desktop);

    phone.prepare(`UPDATE games_games SET other_ids = '{"shelfdb":"7"}' WHERE id = '${portal}'`).run();
    desktop.prepare(`UPDATE games_games SET other_ids = '{"gamedb":"x1"}' WHERE id = '${portal}'`).run();
    push(phone, desktop);
    push(desktop, phone);

    for (const database of [phone, desktop]) {
      expect(bind_methods(() => database, () => undefined).get_game(portal)!.other_ids).toEqual({ shelfdb: "7", gamedb: "x1" });
    }
  });
});
