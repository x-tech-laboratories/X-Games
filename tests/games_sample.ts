// Games written straight into the table, for tests that need games without asking a catalogue, and a small library with
// collections for the tests of the app's shell.

import type { DatabaseSync } from "node:sqlite";

import { record_history } from "../src/shared/history/store.ts";

export type SampleGame = { id: string; title: string } & Record<string, string | number>;

export function insert_games(database: DatabaseSync, games: SampleGame[]): void {
  for (const game of games) {
    const columns = Object.keys(game);
    database.prepare(`INSERT INTO games_games (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`).run(...Object.values(game));
  }
}

const games = [
  { id: "rawg:portal-2", rawg_id: "portal-2", steam_app_id: "620", title: "Portal 2", year: "2011", cover_url: "https://covers.example/portal-2.jpg", genres: "Puzzle", platforms: "PC", developers: "Valve", status: "finished", rating: 9, playtime_minutes: 840, last_played: "2026-07-20", added_at: "2026-07-01" },
  { id: "steam:1145360", steam_app_id: "1145360", title: "Hades", year: "2020", cover_url: "", genres: "Action, Roguelike", platforms: "PC", developers: "Supergiant Games", status: "currently_playing", rating: null, playtime_minutes: 300, last_played: "", added_at: "2026-06-01" },
  { id: "rawg:outer-wilds", rawg_id: "outer-wilds", title: "Outer Wilds", year: "", cover_url: "", genres: "", platforms: "", developers: "", status: "backlog", rating: null, playtime_minutes: 0, last_played: "", added_at: "" },
];

const collections = [
  { name: "Favourites", games: ["rawg:portal-2"] },
  { name: "Couch co-op", games: ["steam:1145360"] },
  { name: "Puzzles", games: ["rawg:portal-2", "rawg:outer-wilds"] },
];

function insert(database: DatabaseSync, table: string, row: Record<string, unknown>): void {
  const columns = Object.keys(row);
  database.prepare(`INSERT INTO ${table} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`).run(...(Object.values(row) as (string | number | null)[]));
}

// Portal 2 finished, Hades being played, Outer Wilds wanted, and their collections; history keeps them as one change,
// as a store call would.
export function seed_games(database: DatabaseSync): void {
  database.exec("BEGIN");
  for (const game of games) insert(database, "games_games", game);
  for (const collection of collections) {
    insert(database, "games_collections", { id: `collection-${collection.name}`, name: collection.name });
    for (const game_id of collection.games) insert(database, "games_game_collections", { game_id, collection_id: `collection-${collection.name}` });
  }
  database.exec("COMMIT");
  record_history(database);
}
