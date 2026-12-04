// @oktis-works/theme-runtime - Theme catalog (engine-aware inheritance)
//
// Resolves logical render keys across the project chain (active → _shared → default)
// without mixing engines. A parent must use the same React/Solid engine as its
// child; cross-engine inheritance is invalid and blocks the child.

import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { ThemeManifest, ThemeRenderEngine } from '../../../../sdk/theme/index.js';
import { CMS_VERSION, checkExtensionCompatibility, validateThemeManifestRender } from '../../../../sdk/validation/index.js'
import { readThemeBuild, validateThemeBuild, type ThemeBuildManifest } from './compiled.js';
import { resolveProjectThemeChain } from './template-resolver.js';
import { validateStyleManifest } from './style-engine.js';

export interface ThemeCatalogEntry {
  name: string;
  dir: string;
  manifest: ThemeManifest | null;
  engine: ThemeRenderEngine;
  build: ThemeBuildManifest | null;
  problems: string[];
}

export interface ThemeCatalog {
  chain: string[];
  entries: ThemeCatalogEntry[];
}

export function readThemeManifest(themeDir: string): ThemeManifest | null {
  const file = join(themeDir, 'theme.json');
  if (!existsSync(file)) return null;
  try {
    const parsed = JSON.parse(readFileSync(file, 'utf-8')) as ThemeManifest;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function themeEngineOf(manifest: ThemeManifest | null): ThemeRenderEngine {
  const engine = manifest?.render?.engine;
  if (engine !== 'react' && engine !== 'solid') {
    throw new Error(`Invalid theme render engine: ${engine}. Must be 'react' or 'solid'.`);
  }
  return engine;
}

export function loadThemeCatalog(themesRoot: string, activeTheme: string): ThemeCatalog {
  const chain = resolveProjectThemeChain(themesRoot, activeTheme);
  const entries: ThemeCatalogEntry[] = [];

  for (const [index, name] of chain.entries()) {
    const dir = resolve(themesRoot, name);
    const manifest = readThemeManifest(dir);

    // The chain always ends with the optional `_shared`/`default` layers, even
    // when the project does not ship them (the scaffold creates none). A layer
    // without theme.json on disk cannot declare a render engine, so it is
    // skipped instead of failing the whole catalog: an absent *optional* layer
    // must not break rendering, and a broken *active* layer (chain[0]) must
    // never be silently replaced by a fallback.
    if (!manifest) {
      if (index === 0) {
        throw new Error(`Active theme "${name}" has no valid theme.json at ${dir}`);
      }
      continue;
    }

    const engine = themeEngineOf(manifest);
    const problems: string[] = [
      ...checkExtensionCompatibility('theme', manifest, CMS_VERSION).map((issue) => issue.message),
      ...validateThemeManifestRender(manifest),
      ...validateStyleManifest(manifest, dir),
    ];

    let build: ThemeBuildManifest | null = null;
    build = readThemeBuild(dir);
    if (!build) {
      problems.push(`compiled theme "${name}" has no dist/theme-build.json (run okcms theme:build)`);
    } else {
      problems.push(...validateThemeBuild(dir, build, engine));
    }

    entries.push({ name, dir, manifest, engine, build, problems });
  }

  for (const entry of entries) {
    const parentName = entry.manifest?.parent;
    if (!parentName) continue;
    const parent = entries.find((candidate) => candidate.name === parentName);
    if (parent && parent.engine !== entry.engine) {
      entry.problems.push(
        `theme parent "${parentName}" uses render engine "${parent.engine}", but child "${entry.name}" uses "${entry.engine}"`
      );
    }
  }

  return { chain, entries };
}

/** True when the theme itself provides the template key. */
export function themeSupportsKey(entry: ThemeCatalogEntry, key: string): boolean {
  if (!key) return false;
  if (!entry.build || entry.problems.length > 0) return false;
  return entry.build.templates.includes(key);
}

/**
 * First theme in the chain that provides `key` for the requested engine.
 * Cross-engine parents are rejected by the catalog and never participate.
 */
export function findTemplateProvider(
  catalog: ThemeCatalog,
  key: string,
  engine: ThemeRenderEngine
): ThemeCatalogEntry | null {
  for (const entry of catalog.entries) {
    if (entry.engine !== engine) continue;
    if (themeSupportsKey(entry, key)) return entry;
  }
  return null;
}

/** Primary entry (active theme) of the catalog. */
export function activeCatalogEntry(catalog: ThemeCatalog): ThemeCatalogEntry | null {
  return catalog.entries[0] ?? null;
}
