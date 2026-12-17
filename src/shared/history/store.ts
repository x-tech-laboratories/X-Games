// Every change to the things a person keeps, such as a game with its collections, or a collection itself, kept as
// versions through X-App's item history: any version can be restored, and a deleted item brought back. The versions sync.

// ── Imports ──────────────────────────────────────────────────────────────────

import { item_history_feature, type ItemKind, type Snapshot } from "@x-tech-laboratories/x-app/app/item_history";
import { read_setting, write_setting } from "@x-tech-laboratories/x-app/settings";
import type { SqlDatabase } from "@x-tech-laboratories/x-app/sql";

export type { ItemChange, Snapshot } from "@x-tech-laboratories/x-app/app/item_history";

// ── Items ────────────────────────────────────────────────────────────────────

const first = (snapshot: Snapshot, table: string) => snapshot[table]?.[0];

export const item_kinds: ItemKind[] = [
  {
    kind: "game",
    label: "Game",
    item_table: "games_games",
    levels: [
      { table: "games_games", column: "id" },
      { table: "games_game_collections", column: "game_id" },
    ],
    watches: [
      { table: "games_games", item_columns: ["id"] },
      { table: "games_game_collections", item_columns: ["game_id"] },
    ],
    name_of: (snapshot) => String(first(snapshot, "games_games")?.title ?? "Game"),
    summary: (snapshot) => String(first(snapshot, "games_games")?.status ?? "").replace(/_/g, " "),
  },
  {
    kind: "game_collection",
    label: "Game collection",
    item_table: "games_collections",
    levels: [{ table: "games_collections", column: "id" }],
    watches: [{ table: "games_collections", item_columns: ["id"] }],
    name_of: (snapshot) => String(first(snapshot, "games_collections")?.name ?? "Game collection"),
    summary: () => "",
  },
];

// ── Keeping ──────────────────────────────────────────────────────────────

// How many days of changes History keeps until the user chooses.
export const default_history_days = 180;

// The days an older version kept under history.keep_days move to the base's history_days once.
export function move_keep_days(database: SqlDatabase): void {
  const old = read_setting(database, "history.keep_days");
  if (old === undefined) return;
  if (read_setting(database, "history_days") === undefined) write_setting(database, "history_days", old);
  database.prepare("DELETE FROM settings WHERE key = 'history.keep_days'").run();
}

export const history_feature = {
  ...item_history_feature(item_kinds),
  on_open: move_keep_days,
};

// Saves a version of every item the writes so far touched, as the base does after each call.
export function record_history(database: SqlDatabase): void {
  for (const history of history_feature.histories) history.record(database);
}

// Leaves the writes since out of the history, such as a cover download, which follows an address the user already saw change.
export function forget_synced_changes(database: SqlDatabase): void {
  for (const history of history_feature.histories) history.forget_touched(database);
}
