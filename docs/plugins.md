# Writing a plugin

X-Games loads plugins from a folder as well as its bundled ones. A plugin from the folder runs with the app's
full rights and is not sandboxed, so install only plugins you trust.

## Where plugins go

- The server: `plugins/` beside its database.
- The desktop app: `plugins/` in its profile folder.
- The Android app loads none; a plugin turned on elsewhere is not run on the phone.

Each plugin is a subfolder holding a `package.json` and one bundled ES module per side:

```json
{
  "name": "x-games-shelf",
  "type": "module",
  "x-plugin": { "store": "dist/store.js", "web": "dist/web.js" }
}
```

- `store` runs wherever the store does: on the server and in the desktop app's main process. It provides store importers
  and game catalogues.
- `web` runs in the page. It gives the plugin its row under **Settings → Plugins** and fills the page's slots. Give
  every plugin a web side, even one that only repeats its manifest, or it has no row to turn it on or off.

The folder is read when the server or the desktop app starts, so a new plugin shows after a restart. Each side's file
is one bundle; on the web side, `react` and `react/jsx-runtime` are the page's own, so leave them out of the bundle.

## The plugin

Both sides default-export a plugin made with X-App's `define_plugin`, the same manifest on each:

```ts
import { define_plugin } from "@x-tech-laboratories/x-app/plugins";

export default define_plugin<MediaPluginApi>({
  id: "someone.shelf",
  name: "Shelf",
  version: "1.0.0",
  app: "x-games",
  app_versions: ">=0.2.0",
  description: "Imports the games on my shelf.",
  settings: [{ key: "api_key", label: "API key", type: "text", default: "", secret: true }],
  start: (context) => {
    context.provide("importer", "shelf", {
      label: "Shelf",
      is_ready: () => String(context.settings().api_key ?? "") !== "",
      run: async (database) => context.services.import_games(database, await read_my_shelf(String(context.settings().api_key))),
      imports_automatically: () => false,
    });
  },
});
```

`app` is `x-games`; a plugin written for X-Media-Tracker, whose manifest says `x-media-tracker`, needs that changed to
load here.

On and off and the settings fields are kept in the synced `plugins` setting, so they hold on every device. A field
marked `secret` is drawn hidden and never shown to other programs.

## What the store side can reach

`MediaPluginApi` is in `src/shared/plugins/host.ts`.

- The `importer` provider: `label`, `is_ready(database)`, `run(database)` giving the counts added and updated, and
  `imports_automatically()`. An importer is listed by `list_sources`, run by `run_source_import` with its id, and runs
  on the automatic imports' schedule when `imports_automatically` says so.
- `context.services`, which writes into the library without reaching into the store:
  - `import_games(database, games)`: games in the shape of `IgdbGame` (`src/shared/games/igdb_export.ts`), matched on
    their title.

Every import adds and merges and never removes anything.

### Game catalogues

The `game_catalog` provider is a `GameCatalog` (`src/shared/games/catalog.ts`), answering in `CatalogGame`'s shape:

```ts
context.provide("game_catalog", "shelfdb", {
  source: "shelfdb",
  label: "ShelfDB",
  missing: "",
  stage: "details",
  game: async (id) => ({ ...empty_game("shelfdb"), other_ids: { shelfdb: id }, title: "Outer Wilds", year: "2019" }),
  search: async (query) => [],
});
```

- `source` is the catalogue's own name, under which a game keeps its id in `other_ids`, such as `{ "shelfdb": "7" }`; a
  game known only by it is tracked as `shelfdb:7`. Pick a name no built-in catalogue uses.
- `missing` says why it cannot be asked, such as `"no key set"`, which search reports; `""` when it can.
- `stage` is when adding or refreshing a game asks it: `"ids"` first, `"details"`, or `"art"` last.
- `game(id)` answers about one game by its id there; `search(query)`, when given, joins search; `find(ids, known)`,
  when given, finds its own id for a game known by others.

Its answers fill in what the built-in catalogues lack and come before Wikidata's. Its ids travel with the library's
games files and stay with the game kept when games are merged.

## What the web side can reach

`PagePluginApi` is in `src/web/plugins.tsx`.

- The `panel` slot: a component drawn in the plugin's dialog below its settings, given the page's `settings` and
  `set_setting`.

A part that throws is left out without taking the page down.
