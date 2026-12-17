import { createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";

import { describe, expect, it } from "vitest";

import { cover_file_methods, to_base64 } from "../src/shared/cover_files.ts";
import { bind_methods, open_store } from "../src/shared/store.ts";
import { is_blank, meet_row, read_transfer, transfer_csv, transfer_file, type TransferTable } from "../src/shared/transfer.ts";

// ── Helpers ──────────────────────────────────────────────────────────────────

function store() {
  const database = new DatabaseSync(":memory:");
  open_store(database);
  return { database, methods: bind_methods(() => database, () => undefined) };
}

// ── Files ────────────────────────────────────────────────────────────────────

describe("transfer files", () => {
  const tables: TransferTable[] = [{ name: "things", required: true, columns: { id: "text", count: "number", rating: "nullable_number", done: "boolean" } }];

  it("writes a CSV file per table and reads each cell back as its column's type", () => {
    const files = transfer_csv(tables, { things: [{ id: "a, b", count: 3, rating: null, done: true, other: "left out" }] });
    expect(files).toEqual({ "things.csv": 'id,count,rating,done\r\n"a, b",3,,1\r\n' });
    expect(read_transfer("games", tables, { csv: { "export/Things.csv": files["things.csv"]! } })).toEqual({ things: [{ id: "a, b", count: 3, rating: null, done: true }] });
  });

  it("leaves out a column the file does not have, so it changes nothing", () => {
    expect(read_transfer("games", tables, { csv: { "things.csv": "id\r\nx\r\n" } })).toEqual({ things: [{ id: "x" }] });
  });

  it("refuses another kind's export, a missing table and a value of the wrong type", () => {
    const file = { app: "x-games", kind: "settings", version: 1, tables: { things: [] } };
    expect(() => read_transfer("games", tables, { json: file })).toThrow("That file is an export of settings, not of games.");
    expect(() => read_transfer("games", tables, { json: "{" })).toThrow("That file is not JSON.");
    expect(() => read_transfer("games", tables, { json: { tables: {} } })).toThrow("not an X-Games export");
    expect(() => read_transfer("games", tables, { json: { ...file, app: "x-books", kind: "games" } })).toThrow("not an X-Games export");
    expect(() => read_transfer("games", tables, { json: { ...file, kind: "games", tables: {} } })).toThrow("The file has no things.");
    expect(() => read_transfer("games", tables, { csv: {} })).toThrow("No things.csv among the files.");
    expect(() => read_transfer("games", tables, { json: { ...file, kind: "games", tables: { things: [{ count: "3" }] } } })).toThrow("things 1's count must be a number.");
    expect(() => read_transfer("games", tables, { csv: { "things.csv": "count\r\nlots\r\n" } })).toThrow("Row 2 of things.csv: count must be a number.");
  });

  it("writes X-Games exports and reads X-Media-Tracker's Games exports too, for the move out of it", () => {
    expect(transfer_file("games", tables, { things: [] })).toMatchObject({ app: "x-games", kind: "games" });
    const things = [{ id: "a", count: 1, rating: null, done: false }];
    expect(read_transfer("games", tables, { json: { app: "x-media-tracker", kind: "games", version: 1, tables: { things } } })).toEqual({ things });
    expect(read_transfer("games", tables, { json: { app: "x-games", kind: "games", version: 1, tables: { things } } })).toEqual({ things });
  });

  it("fills what the tracked item lacks and calls a different value of the user's own a conflict", () => {
    expect(is_blank("[]")).toBe(true);
    expect(meet_row({ notes: "", genres: "Drama", rating: 7 }, { notes: "Loved it", genres: "Crime", rating: 7 }, ["rating", "notes"])).toEqual({ fill: { notes: "Loved it" }, conflict: false });
    expect(meet_row({ rating: 7 }, { rating: 9 }, ["rating"])).toEqual({ fill: {}, conflict: true });
    expect(meet_row({ rating: 7 }, { rating: null }, ["rating"])).toEqual({ fill: {}, conflict: false });
  });
});

// ── Games ────────────────────────────────────────────────────────────────────

describe("Games files", () => {
  it("carries games and their collections into an empty library, pointing DLC at its base game", () => {
    const from = store();
    from.database.exec(`
      INSERT INTO games_games (id, steam_app_id, title, status, owned_platforms, playtime_minutes) VALUES ('steam:620', '620', 'Portal 2', 'played', '["PC"]', 600);
      INSERT INTO games_games (id, title, base_game) VALUES ('title:portal 2 dlc', 'Portal 2 DLC', 'steam:620');
      INSERT INTO games_games (id, title, other_ids) VALUES ('shelfdb:7', 'Outer Wilds', '{"shelfdb":"7"}');
      INSERT INTO games_collections (id, name) VALUES ('collection-1', 'Puzzles');
      INSERT INTO games_game_collections (game_id, collection_id) VALUES ('steam:620', 'collection-1');
    `);
    const to = store();

    expect(to.methods.import_games_file({ json: JSON.stringify(from.methods.export_games_json()) })).toEqual({ added: 3, updated: 0, unchanged: 0, conflicts: [] });
    expect(to.methods.get_game("steam:620")).toMatchObject({ owned_platforms: ["PC"], playtime_minutes: 600, collection_ids: [expect.any(String)] });
    expect(to.methods.get_game("shelfdb:7")).toMatchObject({ other_ids: { shelfdb: "7" } });
    expect(to.methods.get_game("title:portal 2 dlc")!.base_game).toBe("steam:620");
  });

  it("takes X-Media-Tracker's Games export whole, as the move out of it hands it over", () => {
    const from = store();
    from.database.exec(`
      INSERT INTO games_games (id, steam_app_id, title, status, playtime_minutes) VALUES ('steam:620', '620', 'Portal 2', 'finished', 600);
      INSERT INTO games_collections (id, name) VALUES ('collection-1', 'Puzzles');
      INSERT INTO games_game_collections (game_id, collection_id) VALUES ('steam:620', 'collection-1');
    `);
    const file = { ...from.methods.export_games_json(), app: "x-media-tracker" };
    expect(from.methods.export_games_json().app).toBe("x-games");
    const to = store();

    expect(to.methods.import_games_file({ json: JSON.stringify(file) })).toEqual({ added: 1, updated: 0, unchanged: 0, conflicts: [] });
    expect(to.methods.get_game("steam:620")).toMatchObject({ status: "finished", playtime_minutes: 600, collection_ids: [expect.any(String)] });
  });

  it("keeps the larger playtime without asking and offers different owned platforms to settle", () => {
    const { methods, database } = store();
    database.exec(`INSERT INTO games_games (id, steam_app_id, title, owned_platforms, playtime_minutes) VALUES ('steam:620', '620', 'Portal 2', '["PC"]', 600)`);
    const games = [{ id: "steam:620", steam_app_id: "620", title: "Portal 2", owned_platforms: '["PC","Switch"]', playtime_minutes: 900 }];

    const report = methods.import_games_file({ csv: transfer_csv([{ name: "games", columns: { id: "text", steam_app_id: "text", title: "text", owned_platforms: "text", playtime_minutes: "number" } }], { games }) });
    expect(report).toMatchObject({ added: 0, updated: 1 });
    expect(report.conflicts).toEqual([{ id: "steam:620", name: "Portal 2", values: expect.objectContaining({ owned_platforms: ["PC", "Switch"] }) }]);
    expect(methods.get_game("steam:620")!.playtime_minutes).toBe(900);
  });
});

// ── Settings ─────────────────────────────────────────────────────────────────

describe("Settings files", () => {
  it("leaves out keys and tokens unless asked, and an import keeps the keys the file leaves out", () => {
    const from = store();
    from.methods.set_setting("games.grid_size", "large");
    from.methods.set_setting("games.epic_refresh_token", "not-a-real-token");
    expect(from.methods.export_settings(false).settings).toEqual({ "games.grid_size": "large" });
    expect(from.methods.export_settings(true).settings).toMatchObject({ "games.epic_refresh_token": "not-a-real-token" });

    const to = store();
    to.methods.set_setting("games.epic_refresh_token", "this-device-token");
    to.methods.set_setting("games.grid_size", "large");
    expect(to.methods.import_settings(JSON.stringify(from.methods.export_settings(false)))).toEqual({ changed: 0, unchanged: 1 });
    expect(to.methods.export_settings(true).settings["games.epic_refresh_token"]).toBe("this-device-token");
    expect(to.methods.import_settings(from.methods.export_settings(true))).toEqual({ changed: 1, unchanged: 1 });
    expect(() => to.methods.import_settings(from.methods.export_games_json())).toThrow("That file holds no settings.");
  });
});

// ── Covers ───────────────────────────────────────────────────────────────────

function memory_files() {
  const files = new Map<string, Uint8Array>();
  return { files, store: { read: async (name: string) => files.get(name), write: async (name: string, bytes: Uint8Array) => void files.set(name, bytes), has: async (name: string) => files.has(name) } };
}

const poster = new Uint8Array([137, 80, 78, 71, 1, 2, 3]);
const poster_name = createHash("sha256").update(poster).digest("hex");

describe("Cover files", () => {
  it("keeps only images whose bytes match their name, and reads them back by name", async () => {
    const { files, store } = memory_files();
    const covers = cover_file_methods(store);

    expect(await covers.keep_cover_files({ [poster_name]: to_base64(poster), ["0".repeat(64)]: to_base64(poster), "not a name": to_base64(poster) })).toEqual([poster_name]);
    expect([...files.keys()]).toEqual([poster_name]);
    expect(await covers.read_cover_files([poster_name, "1".repeat(64)])).toEqual({ [poster_name]: to_base64(poster) });
  });

  it("keeps an item's cover only when the file carries its image, and otherwise downloads it again", () => {
    const from = store();
    from.database.exec(`INSERT INTO games_games (id, steam_app_id, title) VALUES ('steam:620', '620', 'Portal 2')`);
    from.database.exec(`UPDATE games_games SET cover_url = 'https://covers.example/portal-2.jpg', cover_file = '${poster_name}', cover_file_from = 'https://covers.example/portal-2.jpg' WHERE id = 'steam:620'`);
    const file = from.methods.export_games_json();
    expect(file.tables.games!.find((game) => game.id === "steam:620")).toMatchObject({ cover_file: poster_name });

    const carried = store();
    carried.methods.import_games_file({ json: { ...file, tables: { ...file.tables, covers: [{ name: poster_name }] } } });
    expect(carried.methods.get_game("steam:620")).toMatchObject({ cover_file: poster_name, cover_file_from: "https://covers.example/portal-2.jpg" });

    const left_behind = store();
    left_behind.methods.import_games_file({ json: file });
    expect(left_behind.methods.get_game("steam:620")).toMatchObject({ cover_file: "", cover_file_from: "" });
  });
});
