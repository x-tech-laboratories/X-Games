// Every bundled plugin's manifest, for the settings that hide their secret fields from other programs.

// ── Imports ──────────────────────────────────────────────────────────────────

import type { PluginManifest } from "@x-tech-laboratories/x-app/plugins";

import { epic_manifest, game_catalog_manifests } from "../games/manifests.ts";

// ── Manifests ────────────────────────────────────────────────────────────────

export const plugin_manifests: PluginManifest[] = [...game_catalog_manifests, epic_manifest];
