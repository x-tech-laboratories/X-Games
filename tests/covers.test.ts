import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

import { folder_file_store } from "@x-tech-laboratories/x-app/node_file_store";
import { hash_bytes } from "@x-tech-laboratories/x-app/sync_files";
import { afterEach, describe, expect, it } from "vitest";

import { custom_cover, fetch_covers, referenced_covers, serves_image, stale_covers } from "../src/shared/covers.ts";
import { open_store } from "../src/shared/store.ts";

let folders: string[] = [];

afterEach(() => {
  for (const folder of folders) rmSync(folder, { recursive: true, force: true });
  folders = [];
});

function setup() {
  const database = new DatabaseSync(":memory:");
  open_store(database);
  const folder = mkdtempSync(join(tmpdir(), "x-media-covers-"));
  folders.push(folder);
  const store = folder_file_store(folder);
  const asked: string[] = [];
  const images = new Map<string, string>();
  const fetcher = (async (input: string | URL) => {
    const address = String(input);
    asked.push(address);
    const image = images.get(address);
    return image === undefined ? new Response("gone", { status: 404 }) : new Response(image, { headers: { "content-type": "image/jpeg" } });
  }) as typeof fetch;
  const run = () => fetch_covers({ database: () => database, store, fetch: fetcher });
  const game = (id: string) => database.prepare("SELECT cover_url, cover_file, cover_file_from FROM games_games WHERE id = ?").get(id) as { cover_url: string; cover_file: string; cover_file_from: string };
  return { database, store, asked, images, run, game };
}

describe("kept covers", () => {
  it("downloads a game's cover once and lists it for sync", async () => {
    const { database, store, asked, images, run, game } = setup();
    images.set("https://example.org/portal.jpg", "portal art");
    database.prepare("INSERT INTO games_games (id, title, cover_url) VALUES ('rawg:portal', 'Portal', 'https://example.org/portal.jpg')").run();

    expect(await run()).toBe(1);
    const name = await hash_bytes(new TextEncoder().encode("portal art"));
    expect(game("rawg:portal")).toMatchObject({ cover_file: name, cover_file_from: "https://example.org/portal.jpg" });
    expect(new TextDecoder().decode(await store.read(name))).toBe("portal art");
    expect(referenced_covers(database)).toEqual([name]);

    expect(await run()).toBe(0);
    expect(asked).toHaveLength(1);
  });

  it("takes the image again when the address changes, and keeps the old one when the new one fails", async () => {
    const { database, images, run, game } = setup();
    images.set("https://example.org/old.jpg", "old art");
    images.set("https://example.org/new.jpg", "new art");
    database.prepare("INSERT INTO games_games (id, title, cover_url) VALUES ('rawg:portal', 'Portal', 'https://example.org/old.jpg')").run();
    await run();

    database.prepare("UPDATE games_games SET cover_url = 'https://example.org/new.jpg'").run();
    await run();
    expect(game("rawg:portal").cover_file).toBe(await hash_bytes(new TextEncoder().encode("new art")));

    database.prepare("UPDATE games_games SET cover_url = 'https://example.org/gone.jpg'").run();
    expect(await run()).toBe(0);
    expect(game("rawg:portal")).toMatchObject({ cover_file: await hash_bytes(new TextEncoder().encode("new art")), cover_file_from: "https://example.org/new.jpg" });
  });

  it("tells an image, or bytes of no stated kind, from a missing image or a page", async () => {
    const answering = (response: Response) => (async () => response) as unknown as typeof fetch;
    expect(await serves_image("https://example.org/a.jpg", answering(new Response("art", { headers: { "content-type": "image/jpeg" } })))).toBe(true);
    expect(await serves_image("https://example.org/a.jpg", answering(new Response("art", { headers: { "content-type": "application/octet-stream" } })))).toBe(true);
    expect(await serves_image("https://example.org/a.jpg", answering(new Response("gone", { status: 404 })))).toBe(false);
    expect(await serves_image("https://example.org/a.jpg", answering(new Response("<html>", { headers: { "content-type": "text/html" } })))).toBe(false);
  });

  it("leaves a cover set by hand alone", async () => {
    const { database, asked, run } = setup();
    database.prepare("INSERT INTO games_games (id, title, cover_url, cover_file, cover_file_from) VALUES ('title:mine/2026', 'Mine', 'https://example.org/mine.jpg', 'abc', ?)").run(custom_cover);

    expect(stale_covers(database)).toEqual([]);
    await run();
    expect(asked).toEqual([]);
  });
});
