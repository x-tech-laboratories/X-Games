# X-Games

<a href="https://liberapay.com/BeatLink/donate"><img alt="Donate using Liberapay" src="https://liberapay.com/assets/widgets/donate.svg"></a> <a href="https://ko-fi.com/I4V52ANK6N"><img alt="Support me on Ko-fi" src="https://ko-fi.com/img/githubbutton_sm.svg"></a>

[![Latest release](https://img.shields.io/github/v/release/x-tech-laboratories/X-Games?style=for-the-badge&logo=github&label=Release)](https://github.com/x-tech-laboratories/X-Games/releases/latest)
[![Download AppImage](https://img.shields.io/badge/Linux-AppImage-blue?style=for-the-badge&logo=appimage&logoColor=white)](https://github.com/x-tech-laboratories/X-Games/releases/latest/download/x-games-x86_64.AppImage)
[![Download Flatpak](https://img.shields.io/badge/Linux-Flatpak-4A90D9?style=for-the-badge&logo=flatpak&logoColor=white)](https://github.com/x-tech-laboratories/X-Games/releases/latest/download/x-games-x86_64.flatpak)
[![Download Android APK](https://img.shields.io/badge/Android-APK-3DDC84?style=for-the-badge&logo=android&logoColor=white)](https://github.com/x-tech-laboratories/X-Games/releases/latest/download/x-games.apk)
[![Nix Flake](https://img.shields.io/badge/Nix-Flake-5277C3?style=for-the-badge&logo=nixos&logoColor=white)](nix/flake.nix)

<a href="https://apps.obtainium.imranr.dev/redirect?r=obtainium://add/https://github.com/x-tech-laboratories/X-Games"><img alt="Get it on Obtainium" src="https://x-tech-laboratories.github.io/obtainium.png" height="48"></a>

Games: what you want to play, are playing and have played, under statuses of your own, with ratings, reviews, playtime
and the day last played, the platforms and stores you own each on, DLC under its game, the launchers that start it and
your own collections. It runs as a web page served by your own server, as a desktop app and as an Android app; the
desktop and Android apps keep their own copy of the library, work offline, and sync with the server whenever it can be
reached.

X-Games was split out of [X-Media-Tracker](https://github.com/x-tech-laboratories/X-Media-Tracker), with its history.
To move a library across, export it from X-Media-Tracker's **Settings → Games → Import and export** and import that
file under the same section here; settings are set again by hand.

The sidebar has **Games** and **History**; the bar at the top searches your games and the catalogues.

## Games

- **Statuses:** three groups, starting with IGDB's statuses: Want to play (Wishlist, Backlog), Playing (Currently
  playing, On hold, Endless, Replaying) and Played (Finished, Completed, Abandoned). **Settings → Games → Game
  statuses** renames, reorders and removes them and adds your own, such as Co-op under Playing; a removed status's
  games move to Backlog, Currently playing or Finished, or the group's first status once that is gone too.
- **Library:** every game as its box art or a table row, narrowed to games, DLC or both, by a status or a whole group,
  the platform you own it on and collection, each choice showing how many games it would leave, and sorted by title,
  last played, release, rating, playtime or when added, and optionally grouped under headings by status group, status,
  platform, store, collection, year or rating; the covers small, medium or large as set in Settings.
- **A game's page:** status, picked by group and then within it, rating, playtime and the day last played, edition, the platforms you own it on,
  collections, the review and your notes in rich text, with what the catalogues say of it and a link to each.
- **DLC:** a DLC or expansion names the game it adds to, linked from its page, and a game's page lists its DLC. Steam,
  RAWG, IGDB and GOG say which game a DLC belongs to when it is added or refreshed; **Change** beside **DLC of** sets it by
  hand, or marks a game as not DLC.
- **Search:** the bar at the top, in Games, searches your games, RAWG, IGDB, MobyGames, Giant Bomb, TheGamesDB,
  Steam's store, GOG and Wikidata at once, the same game from several catalogues shown once; a pasted RAWG, IGDB,
  MobyGames, Giant Bomb, TheGamesDB, Wikidata, Steam store, GOG store or itch.io game link is added at once.
- **Steam:** your library, with playtime and the day last played, and your wishlist, imported by hand or on a schedule,
  and your library's categories, each mapped to a status.
- **itch.io:** the games you have bought or claimed, imported by hand or on a schedule.
- **Epic Games Store:** the games your account owns, imported by hand or on a schedule.
- **Launchers:** a game's page starts it in Steam, Heroic, the Epic Games launcher, GOG Galaxy or Lutris.

Wikidata, Steam's store and GOG need no key; GOG is read through the answers its own store uses, which it does not
publish as an API, so they may change. Wikidata matters most: its items name a game's RAWG, MobyGames, Giant Bomb,
Steam, IGDB, TheGamesDB, GOG and SteamGridDB ids, so a game known to one catalogue, such as a game from your Steam
library, is found in the others. Keys for [RAWG](https://rawg.io/apidocs),
[MobyGames](https://www.mobygames.com/info/api/), [Giant Bomb](https://www.giantbomb.com/api/),
[TheGamesDB](https://forums.thegamesdb.net/) and [SteamGridDB](https://www.steamgriddb.com/profile/preferences/api),
and a [Twitch application](https://dev.twitch.tv/console)'s client id and secret for
[IGDB](https://api-docs.igdb.com/), each free for personal use and set under **Settings → Games → Catalogues**, add
that catalogue to search and details. SteamGridDB gives only art: a game's upright cover drawn by its users, found by
its Steam app or its title. Box art comes from MobyGames, Giant Bomb, IGDB or TheGamesDB when set, else from Steam's
or GOG's store art, else from SteamGridDB.

## Steam

Set a [Steam Web API key](https://steamcommunity.com/dev/apikey) and your Steam profile in **Settings → Games → Stores →
Steam**: its 64-bit id (shown at the top of store.steampowered.com/account), its custom URL name, or a link to it; the profile's **Game details** must be public. **Import library** adds
every game you own, owned on PC from Steam, as Currently playing once played and Backlog before; a game already here takes Steam's
playtime and last day played when they are later, leaves the Wishlist for the Backlog, and keeps its status unless it
was still wanted and has now been played. **Import wishlist** adds wished games as Wishlist, and leaves the
status of a game already here alone. With **Import automatically** on, both come in on the schedule under **Settings →
Games → Automatic imports**, with every other store set to. New games from Steam have their
names and box art at once; **Refresh** in Games fills in the rest from the catalogues.

Steam's Web API does not give your library's categories, so the **Categories** part of Steam's dialog reads them from
the Steam client's own file, `userdata/<account>/config/cloudstorage/cloud-storage-namespace-1.json` in Steam's folder:
the desktop app with **Read from this computer**, and every hour on its own, or any device with **Pick file…**. Each
category read is listed with a status to give its games, or **Leave as is**; every tracked game in a mapped category
then takes that status, the one furthest along when it is in several. Nothing is written back to Steam.

## itch.io

Make an [itch.io API key](https://itch.io/user/settings/api-keys) and set it in **Settings → Games → Stores → itch.io**.
**Import library** adds every game your account has bought or claimed, leaving out soundtracks, comics and tools, as
Backlog, owned from itch.io on PC, and on Android when it has an Android download; itch.io gives no playtime. A game
already here, by its itch.io page or else by its title when no itch.io page names it yet, gains the page, the store and
those platforms and leaves the Wishlist. With **Import automatically** on, it comes in on the sources' schedule, as for
Steam. A game's itch.io page is kept as its creator and slug, such as `innersloth/among-us`; its title,
creators, tags and cover are read from the page's `data.json`, which itch.io does not publish as an API, so it may change.

## Epic Games Store

Epic offers no API for a player's library, so the app reads it the way the
[Legendary](https://github.com/derrod/legendary) and Heroic launchers do, through the Epic Games launcher's own sign-in,
and it may stop working whenever Epic changes it. In **Settings → Games → Stores → Epic Games Store**, set the launcher's
client id and secret, found in Legendary's `legendary/api/egs.py`; then **Open sign-in page**, sign in to Epic, and
paste the `authorizationCode` the page shows, or its whole answer, into **Sign in**. **Import library** adds every game
the account owns, leaving out DLC, add-ons and Unreal Engine assets, as Backlog, owned from the Epic Games Store on PC;
Epic gives no playtime. A game already here, by its Epic catalogue item id or else by its title when no Epic id names it
yet, gains the id, the store and PC and leaves the Wishlist. With **Import automatically** on, it comes in on the
sources' schedule, as for Steam. Each import renews the sign-in; one left unused for long runs out, and then you sign in
again, so keep the schedule to a few hours.

EA's games cannot come in: EA offers no API for a player's library.

## Launchers

A game's page has a button for each launcher turned on under **Settings → Games → Launchers** that knows the game, and
it starts the game on the computer the page is open on; a browser asks first. **Launch in Steam** needs the game's Steam
app id. **Launch in Heroic** and **Launch in Epic Games launcher** need Epic's namespace and app name, which the Epic
import keeps. **Launch in Heroic** and **Open in GOG Galaxy** also work from GOG's product number, which refreshing a
game with a GOG id fills in; Galaxy opens the game's page, with its Play button. **Launch in Lutris** needs the game's
Lutris slug: the desktop app finds games installed in Lutris by their store's id or title, and **Change ids** sets the
slug, or any of the others, by hand. The buttons are left out on a phone.

## Coming from IGDB

From IGDB, ask for your data under its **Settings → Privacy**, unzip what it sends, and pick its `index.html` under
**Settings → Games → IGDB → Import IGDB**. Want to Play, Playing and Played become statuses, an entry's own status
(such as Abandoned) winning, and a game in several lists takes the furthest along; your own lists become collections,
with ratings and reviews too. The export names no ids, so games are matched by title, and new ones have only their
title until **Refresh** in Games finds them on Wikidata.

## Automatic imports

The Steam, itch.io and Epic Games Store imports, and any plugin's from the plugins folder, run on one schedule when
**Import automatically** is on in their dialogs: the server and the desktop app check every hour and import once the
hours set under **Settings → Games → Automatic imports** (6 unless set) have passed since the last run. The last run
syncs, so they do not both run it, and the section shows when it ran and what each store did.

## Running it

```sh
nix-shell nix/shell.nix   # Node 24 and an Electron that runs on NixOS
npm install
npm run hash-password -- dev-data/password.hash        # the owner's password, asked for, which the dev server reads
npm run dev:server        # the server on http://127.0.0.1:7820, with the data in dev-data/
npm run dev:web           # the page with live reload, reaching that server
npm run dev               # the desktop app, with its profile in dev-data/desktop
```

`npm run build` type-checks and builds the page into `out/web`; `npm start` serves it. `npm run build:desktop` builds
the desktop app into `out/`, and `npm run build:android` builds the phone's page and makes or updates the Capacitor
project in `android/`, which is not kept in git (build the app itself in `nix develop ./nix#android` with
`cd android && ./gradlew assembleDebug`). `npm run dist` builds the AppImage and Flatpak bundle. `npm run icons` draws
every icon again from `resources/icon.svg`.

## Configuration

The server reads a JSON file named by `X_GAMES_CONFIG`; `config.example.json` is the complete default:

| Field            | Means                                                     |
| ---------------- | --------------------------------------------------------- |
| `database`       | the SQLite file, made if missing                          |
| `backups_folder` | where the server's backups are kept                       |
| `plugins_folder` | the plugins installed on the server; none without it      |
| `sync_address`   | where devices reach the server's sync, ending in `/api/`  |
| `sync_port`      | the sync port, TCP and UDP, 27821 unless set              |

The address and port come from `X_GAMES_HOST` and `X_GAMES_PORT` (or `--host` and `--port`), 127.0.0.1:7820 unless
set. Sync listens on port 27821, TCP and UDP, or `X_GAMES_PEER_PORT`. The owner's password is read from the file
`X_GAMES_PASSWORD_HASH_FILE` names, written by `npm run hash-password -- <file>`. `x-games --help` lists every option.

## Plugins

Every store and catalogue is a plugin bundled with the app, one per service, on the X-App plugin host: RAWG, IGDB,
MobyGames, Giant Bomb, TheGamesDB, Steam, GOG, Wikidata, itch.io, SteamGridDB and the Epic Games Store. Each has a side
in the store, which provides its catalogue or importer, and a side in the page, a row in its section of Settings whose dialog holds its switch, its settings and its
panel. Keys are secret settings, never shown to other programs. On or off and their settings are synced like any other
setting, so a plugin turned off on one device is off everywhere, and its calls refuse while it is off.

More plugins can be installed in a plugins folder: `plugins/` beside the server's database, or in the desktop app's
profile folder; the Android app loads none. They are listed under **Settings → Plugins** after a restart, and load only when they name `x-games`; one
written for X-Media-Tracker needs its app changed. A plugin from
the folder runs with the app's full rights and is not sandboxed, so install only ones you trust. To serve their page
side, the page allows `data:` scripts. [docs/plugins.md](docs/plugins.md) explains how to write one. Plugins run
with the app's full rights; only bundled plugins are loaded.

## Signing in

An install has one owner and no other users. A browser signs in with the owner's password alone, from the file
`X_GAMES_PASSWORD_HASH_FILE` names, which `npm run hash-password -- <file>` writes after asking for the password rather
than taking it on the command line; an older accounts file with several lines signs in with the first. Unless "Keep me
signed in" is ticked, the session ends when the browser closes; ticked, it lasts until it is signed out from **Your
account**. There the owner changes the password, turns on a second factor, sees where they are signed in and makes
tokens.

## Sync

Every copy of the library is a peer of the others: the server, each desktop app and each phone, syncing over
[js-libp2p](https://libp2p.io) through X-App. Link two of them once: press **Link a device** under **Settings → Sync**
on either one, pick the other from the devices found on the network (or type its address), and check that both show
the same code before accepting on both. The two copies merge, and the newest change to each value wins. After that,
changes go both ways within seconds, a device that is offline catches up once it is back, and each device passes on
what it took from the others. A game's id is its strongest id, so a game added on two devices stays one.

A computer or server syncs on port **27821**, TCP for computers and UDP for phones, which a firewall must let in. Old
and new versions do not sync with each other, so update every device together.

### The desktop app and its daemon

The desktop app is a window onto a daemon that holds the library, its covers, plugins, sync, scheduled imports and
backups. "This computer" is a daemon the window starts on its own Unix socket (`$XDG_RUNTIME_DIR/x-games/daemon.sock`).
It keeps running with the window closed unless **Settings → Desktop app → Keep running in the background** is off, and
starts at login unless **Start at login** is off. **Quit completely** stops it too. `x-games-desktop --daemon` starts
only the daemon.

**Daemon settings**, folded at the end of Settings, choose which daemon the window works on: this computer's, or
another at its https address, signed in once with its owner's password. The window then shows that daemon's library,
covers and plugins. They also say whether web pages on other devices may reach this computer's daemon, always over
https. None of it changes sync between devices.

### Covers

Every device keeps every cover whole, so the library shows them offline. Whichever device or server first sees a new or
changed cover address downloads the image, and sync carries it to the others. A refresh that finds a new address takes
the image again. Covers are not in the backups, since they can be taken again. The server keeps them in a `covers`
folder beside its database, the desktop app in its profile folder, and the phone in its own storage.

## Backups

Every copy of the library backs itself up: daily by default, keeping the last 14, and always before a restore, before
a sync takes the other copy, and before an upgrade changes the database. **Settings → Backups** takes one by hand, sets
the schedule and lists every backup to restore or delete. The schedule belongs to that device or server and is never
synced. The desktop keeps them in `backups/` beside its database, Android in a folder you pick, and the server in
`backups_folder`, where only the signed-in owner sees them.

## Import and export

**Settings → Games → Import and export** saves the library. **Export JSON** saves it whole in one file; **Export CSV**
saves a zip with one CSV file per table, such as `games.csv`, `collections.csv` and `game_collections.csv`. Both hold the games
and their collections, and both carry the kept cover images,
except on a phone, whose covers are fetched again from their addresses.

**Import…** reads a JSON export, a CSV zip, or its CSV files picked together, and never removes anything. It reads
X-Media-Tracker's Games exports as well as X-Games' own. New games are added whole. A game already here, found by any
id or by its title and year, gains the file's collections and any field it has empty, and keeps the larger playtime
and the later day last played. Where the file says otherwise of what is yours, such as a status, rating, notes or
owned platforms, the merge window opens for each such game in turn, with the file as a column: pick what it keeps and **Save**, **Skip** it, or **Skip the rest**.
`export_games_json`, `export_games_csv` and `import_games_file` do the same through the API and MCP, answering the
games to settle with `merge_games`.

**Settings → General → Import and export** saves every setting as one JSON file, and reads one back. Keys and tokens for
other services are left out unless **Include keys and tokens** is on; an import keeps the value of any setting the file
leaves out, so keys set here stay. Through MCP, `export_settings` always leaves keys and tokens out.

## Merging

**Merge…** on a game's page opens the merge window: the game as each tracked copy of it and each catalogue knows it,
side by side, one row per field. Click the value each field keeps; **Prefer** makes one column win every field left
alone, a field the preferred column lacks comes from the first column that has it, and **Keep all** joins lists such as
genres. **Other tracked copies** offers games that look like the same one, such as a game imported from Steam and added
again from RAWG, or finds one by name; once added, **Yours** compares your status, rating, playtime
and the rest, and **Keep** picks the copy that stays. Merging moves every collection into it, points DLC at it and removes
the others; History can bring them back. With no other copy, it only picks the game's details from the
catalogues. `merge_games` does the same through the API and MCP.

## History

Every change to a game (its collections included) and to a collection is kept as a version, whichever device, page, API call or MCP tool made it. **History** in the sidebar lists the latest changes;
any version can be restored, and a removed game brought back with its collections. Versions sync. Changes older than
**Settings → General → History** (180 days unless set) are pruned, each item keeping its latest.

## Other programs: the API and MCP

Every call the page makes is open to other programs on the server, behind a token made on **Your account** and sent as
`Authorization: Bearer <token>`:

- **API:** `POST /api/call/<method>` with the arguments as a JSON list in order, or by name as a JSON object.
  `GET /api/openapi.json` describes every call.
- **MCP:** `/api/mcp` serves every call as a tool over streamable HTTP, the calls that only read marked read-only:

  ```sh
  claude mcp add --transport http x-games https://<server>/api/mcp --header "Authorization: Bearer <token>"
  ```

The catalogues' and stores' keys and the Epic sign-in are left out of what MCP reads.

## NixOS

```nix
inputs.x-games.url = "github:x-tech-laboratories/X-Games?dir=nix";

imports = [ x-games.nixosModules.default ];
services.x-games = {
  enable = true;
  adminsFile = "/etc/x-games/password-hash";   # the owner's password hash
  openFirewall = true;   # the web UI's port, and syncPort (27821) on TCP and UDP
};
```

`syncPort` moves the sync port.

The flake lives in `nix/`, so the input needs `?dir=nix`. The module is X-App's. The server keeps its plugins in
`plugins/` beside its data. `packages.default` is the server and `packages.desktop` the desktop app.

## Layout

```
src/
  server/    main.ts on X-App's run_server, and the services the server and the daemon share
  daemon/    main.ts on X-App's run_daemon, and this computer's Steam and Lutris readers
  main/      the window, one call to X-App's run_desktop
  preload/   the desktop page's bridge, one call to X-App's run_preload
  web/       the React page on X-App's render_app, one folder per feature
  shared/    the store every host runs (store.ts is the define_app), one folder per feature
tests/       one *.test.ts per behaviour
config/      the TypeScript, Vite, Electron, Vitest and electron-builder configs, each from X-App's presets
docs/        architecture.md, plugins.md, decisions.md
nix/         the flake on X-App's Nix lib: app.nix, flake.nix, shell.nix
```

## Credits

X-Games is built on these services and the people who keep them:

- [RAWG](https://rawg.io/): game details, through its API.
- [MobyGames](https://www.mobygames.com/): game details and box art, through its API.
- [Giant Bomb](https://www.giantbomb.com/): game details and box art, through its API.
- [IGDB](https://www.igdb.com/), of Twitch: game details and box art, through its API.
- [TheGamesDB](https://thegamesdb.net/): game details and box art, through its API.
- [GOG](https://www.gog.com/): game details and store art, through the answers its store uses.
- [SteamGridDB](https://www.steamgriddb.com/): box art drawn by its users, through its API.
- [Wikidata](https://www.wikidata.org/), of the Wikimedia Foundation: game details and the ids that link the other
  catalogues, under CC0.
- [Steam](https://store.steampowered.com/): game details, library art, and your library, playtime and wishlist.
- [itch.io](https://itch.io/): a game page's details and cover, and your library, through its API.
- [Epic Games Store](https://store.epicgames.com/): your library, its titles and box art, through the launcher's sign-in.

None of them endorse this app. The names are their owners' trademarks.

## License

GPL-3.0-or-later.
