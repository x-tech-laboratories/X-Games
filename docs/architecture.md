# How X-Games is put together

## One app, every host

X-Games runs on X-App's base app. `src/shared/store.ts` is its `define_app`: its name, ports (7820 for the server, 27821
for sync on TCP and UDP), files (`games.db`, backups named `games-<time>.db`), the `xg` token prefix, the covers it keeps
as synced files, its three host tables and its features. Each entry point is one call into X-App: `run_server` in
`src/server/main.ts`, `run_daemon` in `src/daemon/main.ts`, `run_desktop` in `src/main/index.ts`, `run_preload` in
`src/preload/index.ts` and `render_app` in `src/web/main.tsx`, which picks the host the page runs on:

| Host    | Where the data is                                   | How a call travels                                              | Sync                              |
| ------- | --------------------------------------------------- | --------------------------------------------------------------- | --------------------------------- |
| web     | the server's SQLite file                            | `POST api/call/<method>` with the arguments as JSON             | the server's own `sync_peer`      |
| desktop | the chosen daemon's: this computer's or a server's  | IPC through the preload to the main process, then to the daemon | the local daemon's `sync_peer`    |
| android | SQLite in WebAssembly, saved to IndexedDB           | straight to the store in the same page                          | X-App `sync_peer` in the page     |

The work beside the calls is X-Games' services, the same on the server and the daemon (`src/server/services.ts`): the
plugins folder's store sides, cover downloads and the stores' scheduled imports. The daemon's services
(`src/daemon/services.ts`) add this computer's Steam categories, read on their schedule, and answer the two host tables
kept to this computer, `steam_files` and `launchers` (`src/shared/this_computer.ts`), which the window always reaches on
its own daemon and which are never reached from the network or MCP. The phone downloads covers itself (`src/web/hosts/phone_covers.ts`). The server and the daemon both
answer `cover_files` (`src/shared/cover_files.ts`), which reads the kept cover images by name and keeps the ones an
imported file brings: an export carries each kept cover's image in its `covers` table, and an import keeps a game's
cover only when the file brought its image, so a library moved by export and import keeps its covers. A phone has no
such host, so its exports carry no images and covers imported there are downloaded again.

## The desktop app

The desktop app is two programs, as X-App runs every desktop app: a daemon that holds `games.db` in the profile with
its backups, covers and plugins, runs sync and the services, and answers on a Unix socket with the window closed; and
the window, which starts it and passes every call of the page to the daemon chosen under Daemon settings (This
computer, or another daemon at its https address, signed in to once with its owner's password). This computer's sync, peer listening, certificates, Steam
files, launchers and own settings always go to its own daemon. Covers show from `x-games-file://<name>` and the plugins' web files through
`read_plugin_file`, each from this computer's folders or by GET from the server in use. The window opens the game launchers' links in
their own apps.

Views never ask which host they are on. They call `calls().<method>(...)` from `src/web/api.ts` and load with
`use_data`, which reloads quietly whenever `data_watch` is bumped: after this page writes, and when another page or
device changed something.

The catalogues are asked from wherever the store runs: the server, the desktop app's daemon, or the phone's page
through Capacitor's native HTTP, so no browser cross-origin rule applies.

## Features

A feature is two folders:

- `src/shared/<feature>/store.ts` exports a `define_feature({ id, migrations, tables, methods, api, setting_defaults })`.
  - Tables are written once in `schema.ts`; `npm run db:generate` writes each change as a migration under `migrations/`
    and bundles them into `migrations/index.ts`. A released migration is never edited.
  - `tables` lists the tables that sync, parents first, read by `synced_tables(...)` from the schema's primary keys.
  - `methods` take the database first, then the page's arguments, and run synchronously or return a promise. A method
    that only reads is named `list_`, `get_`, `search_`, `lookup_` or `export_`.
  - `api` describes every method for other programs in `src/shared/<feature>/api.ts`; the server serves them as MCP
    tools at `/api/mcp`, as `/api/openapi.json`, and lets `/api/call/<method>` take the arguments by name.
  - Settings keys are namespaced, such as `games.grid_size`, with their defaults in the feature's `settings.ts`.
- `src/web/<feature>/index.tsx` exports its view, its pages for the sidebar, its sections for the Settings page and
  anything it puts in the top bar, such as the game search.

`src/shared/store.ts` and `src/web/pages.tsx` list the features; nothing else knows them. Games is the one section of
the sidebar (`#/games`), with the game search in the top bar (`use_chrome`) and its own category on the Settings page,
beside the base's sections and the app's Plugins. History follows it.

## Games

`src/shared/games/`:

- `model.ts` holds the rules that need no database, and is the games file the page imports for more than types:
  the statuses in their three groups, IGDB's built in and the user's list in the synced `games.statuses` setting, with
  older or removed ones read as their nearest, which ids name one game, pasted links, platforms, playtime, sorting and the Games library's filters with
  counts.
- `schema.ts`: `games_games`, keyed by the strongest id (`rawg:…`, else `mobygames:…`, `giantbomb:…`, `wikidata:…`,
  `steam:…`, `igdb:…`, `thegamesdb:…`, `gog:…`, `steamgriddb:…`, `itchio:…`, `epic:…`; an IGDB game with none is `title:<title>`), with the platforms a copy is owned on and the
  stores it is owned from as JSON lists and, for DLC, `base_game`: the key of the game it adds to, such as `steam:620`, or a library id, found among
  the tracked games by any id (`find_base_game` in `model.ts`); `none` once set by hand as not DLC, so the catalogues
  stop filling it in. Its `status` column still defaults to an older status, read as Backlog, since changing a default
  rebuilds the table and would drop its collection links. `other_ids`, a JSON object of ids from catalogues with no column of
  their own, such as one from the plugins folder, by the catalogue's source, matched with `json_extract` and joined on a
  refresh or a merge; it is a sync map column, each catalogue's id syncing on its own, so two devices adding different
  catalogues' ids at once keep both.
  `games_collections` and `games_game_collections`. All of them sync. The tables keep the `games_` prefix they had in X-Media-Tracker.
- `rawg.ts`, `igdb.ts`, `mobygames.ts`, `giantbomb.ts`, `thegamesdb.ts`, `gog.ts`, `steamgriddb.ts`, `wikidata.ts`,
  `steam.ts` and `itchio.ts` are the catalogues' clients, each answering in `catalog.ts`'s shape. Adding or refreshing a game asks
  Wikidata first, by any id known, for the ids every other catalogue gives it, then RAWG, IGDB, MobyGames, Giant Bomb
  and TheGamesDB (each only with its key), GOG, Steam's store and itch.io by their own ids, and last SteamGridDB (with its key)
  for art, by its id, the Steam app or else the title and year; words come from the richest catalogue first and box art
  from the one best at it. Adding or refreshing a game keeps the first box art that serves an image, so art a
  catalogue lists but no longer has gives way to the next catalogue's, then Steam's library art and a wide picture; the
  address of the image already kept is not asked again, and when none answers the best stays. A cover set by hand is marked `cover_by_hand` and no refresh replaces it. Search asks all but SteamGridDB at once and joins the same game into one result. Wikidata
  and MobyGames are asked one request at a time and IGDB four a second, as they ask; IGDB's Twitch access is asked for
  once and kept in memory. A GOG id is a store page's slug, as Wikidata keeps it without its `game/`, and the client
  reads the product number from that page. An itch.io id is a page as `creator/slug`, which Wikidata keeps as its link;
  itch.io has no search, so it answers only by that page's `data.json`. The keys come from each catalogue's plugin settings and never appear in an error or a log.
- `steam.ts` also reads a profile's owned games, with playtime, and its wishlist, and `itchio.ts` an account's owned
  keys through itch.io's API, page by page until one is empty, and `epic.ts` an Epic Games Store account's library
  through the launcher's sign-in, with the launcher's client id and secret from its plugin's settings, renewing the kept
  sign-in on every import and asking the catalogue only about games not yet tracked by their Epic id. The Steam,
  itch.io and Epic plugins provide these imports as importers, run on the sources' one schedule (see Plugins).
- `steam_collections.ts` reads the Steam client's library categories file; `import_steam_categories` gives games in a
  category mapped in `games.steam_category_statuses` its status. The desktop finds the file in Steam's folder
  (`src/daemon/steam_categories.ts`) and answers it through the `steam_files` host table, kept to this computer, and imports it on the Steam schedule.
- `launch.ts` makes a game's links into the launchers turned on in `games.launchers`: Steam by the Steam app id, Heroic
  and the Epic Games launcher by `epic_namespace` and `epic_app_name`, which the Epic import keeps, GOG Galaxy and Heroic
  by `gog_product_id`, which GOG's details give, and Lutris by `lutris_slug`. These never name a game in the library. The
  desktop's daemon reads the games installed in Lutris from its `pga.db` (`src/daemon/lutris.ts`) through the `launchers` host table, so the
  page finds a game's slug there by its store's id or title, and its window lets each launcher's scheme out to the
  installed app. The page leaves the buttons out on a phone.
- `igdb_export.ts` reads IGDB's data export page, by its tables' headers and without a DOM: lists as statuses or
  collections, ratings and reviews, each game by its title alone.

## Plugins

Every store and catalogue is a bundled X-App plugin, one per service, each named once by a manifest in
`src/shared/games/manifests.ts`. A manifest lists the service's own settings, its keys marked `secret`.

- The store's side (`src/shared/plugins/host.ts`) is a plugin host that `open_plugin_host` makes afresh for each use, so
  a plugin switched on, or given a key, on any device holds at once. Plugins provide an `importer` or a `game_catalog`.
- Both hosts keep on or off and each plugin's settings in the synced `plugins` setting. `without_secret_settings`
  (`src/shared/settings.ts`) replaces each secret that is set with X-App's `hidden_secret` in what the server, the API
  and MCP give, and writing `plugins` back, or importing a settings file, gives a still hidden secret its stored value.
- The games feature's `on_open` runs each time the database opens and moves the catalogue and store keys once kept as
  settings into their plugins (`move_settings_into_plugins`).
- Plugins from a folder (`docs/plugins.md`) are loaded by the server from the config's `plugins_folder` (`plugins/`
  beside its database under the NixOS module) and by the desktop from its profile, with X-App's `load_plugin_folder`
  and their `store` side; `use_folder_plugins` adds them to every host after the bundled ones, and the host hands every
  plugin the `services` the store gives (`know_plugin_services` in `src/shared/store.ts`). The page imports their `web`
  side with `load_plugin_modules`: from the server's `/api/plugins/` behind sign-in, or on the desktop through
  `page().read_plugin_file` and `bridge_fetch_text` from the daemon the window works on. A phone loads none. A plugin
  loads only when its manifest names `x-games`.
- The page's side (`src/web/plugins.tsx`) gives each plugin a row in Games' settings, whose dialog shows its on or off,
  its settings and what it puts in the `panel` slot, such as IGDB's data export or Epic's sign-in.

Sources:

- `list_sources`, `run_source_import` and `run_due_imports` (`src/shared/sources/store.ts`) go through the importers of
  Steam, itch.io and the Epic Games Store, and of any plugin from the folder that provides one; each importer gives the
  counts added and updated, and the stores import into Games through the games store.
- `keep_importing` (`src/shared/sources/schedule.ts`) checks the automatic imports hourly on the server and the desktop;
  the last run syncs, so they do not both run it. Its hours are set under Settings → Games → Automatic imports
  (`src/web/sources/SourceSettings.tsx`). `keep_reading_steam_categories` (`src/shared/games/schedule.ts`) reads
  Steam's categories file hourly on the desktop.
- IGDB's data export and Steam's categories need the IGDB and Steam plugins.

Game catalogues (`src/shared/games/plugins.ts`): each provides a `GameCatalog` (`src/shared/games/catalog.ts`) built
with the key from its settings, or saying the key is missing, which search reports. Adding or refreshing a game asks the
catalogues that are on by stage: `ids` (Wikidata, which finds the ids the others know the game by), then `details`, each
by its own id, then `art` (SteamGridDB, which finds its own id from what the others said). Search asks each that has a
`search`, in the manifests' order.

## Merging

`src/shared/merging.ts` holds what merging shares: a catalogue's answer in a tracked row's own shape, and the checks
before a merge writes. `lookup_game_sources` gives each catalogue's own answer from the same lookups as adding, and
`merge_games` writes the values picked onto the copy kept, moves the others' collections to it, points DLC at it and
removes them, in one transaction. The page's window is `src/web/merging.tsx` on X-App's `MergeGrid`, with the game's
fields in `src/web/games/merge.tsx`.

## Import and export

`src/shared/transfer.ts` moves the library in and out as tables: `transfer_file` writes them as one JSON export whose
envelope says `app: "x-games"`, `transfer_csv` as one CSV file per table through X-App's `csv`, and `read_transfer`
reads either back into rows typed by each column, refusing another kind's export. It also reads an envelope that says
`app: "x-media-tracker"`, so X-Media-Tracker's Games export comes across whole. `meet_row` fills what a tracked item
lacks and calls a different value of a column the user keeps a conflict. `src/shared/games/transfer.ts` names the
tables and the columns the user keeps, and `import_games_file` matches games by any id, maps collections by name, points DLC
at its base game, keeps the larger playtime, and answers the conflicts with the file's values. The page
(`src/web/transfer.tsx`) zips and unzips the CSV files through X-App's `zip`, and `settle_imported` opens the merge
window for each conflict with the file as a column. Settings travel on their own as `export_settings` and
`import_settings`, which leave out the secret settings the feature names unless asked.

## History

`src/shared/history/store.ts` keeps a version of every game (with its collections) and every collection a write touches through X-App's `item_history_feature`. The base records after every write, so the
page, the API and MCP are all covered; writes that arrive by sync are left to the device that made them. Versions older
than `history_days` (180 unless changed) are pruned, each item keeping its newest.

## Sync

The server and every device run the same store, and each is a peer of the others through X-App `sync_peer`. X-App
`sync_engine` stamps every write to a synced table through triggers, value by value; the newest write of each value
wins. Two copies link once with **Link a device** (X-App `sync_link`): either asks, both show the same code made from
one-time keys, and the user accepts on both; then they merge with nothing asked. Each sends its changes within seconds,
takes the other's in the same round trip, and keeps working offline. Every call is sealed between the two devices, so
sync needs no account.

The calls travel over [js-libp2p](https://libp2p.io) (X-App `peer_node` and `peer_wire`): each daemon, the server's
included, is a libp2p node whose peer ID comes from `sync-peer-key` beside the database, streams are Noise-encrypted,
devices find each other by mDNS, and a reachable daemon relays for one that cannot be reached. Daemons listen on TCP and
phones reach them over WebRTC-Direct on UDP, both on the sync port **27821** (`ports.peer` in `src/shared/store.ts`;
X-App keeps every app's from 10000 to 32767, so it moved up from 7821). `X_GAMES_PEER_PORT`, `sync_port` in the
server's config, the NixOS module's `syncPort` (which `openFirewall` opens on TCP and UDP) or Settings move it. A phone
listens for nothing and dials out. `POST /api/device/get_sync_status` on the daemon's socket lists the node's
addresses, each ending in `/p2p/` and its peer ID. Old and new versions do not sync with each other, so every device
is updated together.

## Signing in

An install has one owner and no other users or roles. In a browser the page shows X-App's `SignInForm`, which asks for
the owner's password alone, from the `X_GAMES_PASSWORD_HASH_FILE` file; the server runs `register_accounts` on an
`AccountStore` kept apart from the library, so a restore never changes who can sign in. A desktop app that works on
another daemon signs in once under Daemon settings with its owner's password, for a token of its own.

## Covers

`src/shared/covers.ts` keeps every game's cover on every device. `games_games` has `cover_file`, the name of a file
synced through X-App `sync_files` (the sha256 of its bytes), and `cover_file_from`, the address it was taken from, or
`custom` for one set by hand, which is never replaced. `keep_fetching_covers` runs on the server, the desktop and the
phone. Every minute, and soon after a write, it downloads the image of each game whose `cover_url` differs from
`cover_file_from`. Each sync peer is given `referenced_covers`, so after each exchange it sends the other device the
files it lacks and fetches the ones it lacks itself. The page shows a kept cover through `use_cover`
(`src/web/covers.tsx`), with the base's `page().file_src` naming where each host serves it from: the server's
`api/files/<name>`, the desktop's `x-games-file://<name>` scheme, or a blob address on the phone. The covers are the
app's `synced_files`, kept in `covers/` beside the database. It falls back to the address until the file is there.
