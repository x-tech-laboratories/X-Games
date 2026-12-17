// The real X-Games server on a throwaway folder, its schedules off, for the tests that reach it over HTTP.

import { mkdtempSync, writeFileSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { run_server, type RunningServer } from "@x-tech-laboratories/x-app/app/server";
import { hash_password } from "@x-tech-laboratories/x-app/server/passwords";
import { vi } from "vitest";

import { media_services } from "../src/server/services.ts";
import { app } from "../src/shared/store.ts";

// The made-up password of the throwaway owner, root.
export const admin_password = "a long enough password";

// A port nothing listens on, since the server's config takes no port 0.
async function free_port(): Promise<number> {
  const probe = createServer();
  await new Promise<void>((resolve) => probe.listen(0, "127.0.0.1", resolve));
  const { port } = probe.address() as { port: number };
  await new Promise((resolve) => probe.close(resolve));
  return port;
}

export interface GamesServer extends RunningServer {
  // The folder holding the config, the data folder (data/) and the backups.
  folder: string;
  // A token of the owner's own, for a device signed in once.
  token: string;
}

export async function start_games_server(options: { web_folder?: string; plugins_folder?: string } = {}): Promise<GamesServer> {
  const folder = mkdtempSync(join(tmpdir(), "x-games-server-"));
  const config = join(folder, "config.json");
  writeFileSync(config, JSON.stringify({
    database: join(folder, "data", "games.db"),
    backups_folder: join(folder, "backups"),
    sync_address: "https://games.example.org/api/",
    ...(options.plugins_folder ? { plugins_folder: options.plugins_folder } : {}),
  }));
  const accounts_file = join(folder, "password.hash");
  writeFileSync(accounts_file, `root:${hash_password(admin_password)}\n`);
  vi.spyOn(console, "info").mockImplementation(() => undefined);
  const running = await run_server(app, {
    web_folder: pathToFileURL(options.web_folder ?? join(folder, "web")),
    argv: ["--port", String(await free_port()), "--host", "127.0.0.1"],
    env: { X_GAMES_CONFIG: config, X_GAMES_PASSWORD_HASH_FILE: accounts_file, X_GAMES_DECLARED_FILE: "" },
    services: media_services({ schedules: false }),
  });
  const login = await running.server.inject({ method: "POST", url: "/api/login", payload: { password: admin_password, device: "tests" } });
  return { ...running, folder, token: (login.json() as { token: string }).token };
}
