// @oktis-works/cms - Compiled theme dev watcher (Solid-only)
//
// `okcms dev` starts one watcher per Solid theme. The watcher rebuilds
// a versioned server artifact plus `dist/theme-build.json` on source changes; the web
// runtime imports the new artifact by `buildId`, so no restart is required.
// Production never watches: `okcms theme:build` / `okcms redeploy` build once.

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { loadProjectConfig } from './project-config.js';
import { readThemeManifest } from './theme-build.js';
import { readThemeBuild } from '../server/modules/themes/runtime/index.js';

export interface ThemeWatchersOptions {
  cwd?: string;
  log?: (message: string) => void;
}

/**
 * Builds compiled themes once and keeps watching their sources. Returns a
 * stop function that closes every watcher. Only React/Solid themes are watched.
 */
export async function startProjectThemeWatchers(
  opts: ThemeWatchersOptions = {}
): Promise<() => void> {
  const cwd = opts.cwd ?? process.cwd();
  const log = opts.log ?? ((message: string) => console.log(message));
  const config = loadProjectConfig(cwd);
  const themesDir = join(cwd, config.themesDir);
  if (!existsSync(themesDir)) return () => {};

  const entries = readdirSync(themesDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('_') && !entry.name.startsWith('.'))
    .map((entry) => entry.name)
    .sort();

  const stops: Array<() => void> = [];
  const { watchTheme } = await import('./theme-builder/index.js');

  for (const name of entries) {
    const themeDir = join(themesDir, name);
    const manifest = readThemeManifest(join(themeDir, 'theme.json'));
    const engine = manifest?.render?.engine;
    if (engine !== 'solid') continue;

    log(`[theme:dev] watching ${name} (${engine})`);
    
    // Verify theme source files exist before starting watcher
    const entrySource = manifest?.render?.entry ?? 'src/entry-server.tsx';
    const styleSource = manifest?.stylesConfig?.entry ?? 'src/theme.css';
    if (!existsSync(join(themeDir, entrySource))) {
      log(`[theme:dev] ${name}: entry source not found: ${entrySource}`);
      continue;
    }
    if (!existsSync(join(themeDir, styleSource))) {
      log(`[theme:dev] ${name}: style source not found: ${styleSource}`);
      continue;
    }

    const stop = await watchTheme(
      { themesRoot: themesDir, themeName: name },
      (event) => {
        if (event.type === 'error') {
          log(`[theme:dev] ${name} build failed: ${event.error?.message ?? 'unknown error'}`);
          return;
        }
        const result = event.result;
        if (!result) return;
        log(
          `[theme:dev] ${name} rebuilt (${result.engine}, buildId ${result.buildId ?? 'n/a'}, templates=${result.templates.join(',')})`
        );
      }
    );
    stops.push(stop);

    // Verify initial build produced the expected assets
    const build = readThemeBuild(themeDir);
    if (!build) {
      log(`[theme:dev] ${name}: WARNING - theme build manifest not found after initial build`);
    } else {
      const hasStyle = build.styles?.some((s: string) => existsSync(join(themeDir, s))) ?? false;
      const hasEntry = build.entry && existsSync(join(themeDir, build.entry));
      if (!hasStyle) log(`[theme:dev] ${name}: WARNING - theme styles not found in build output`);
      if (!hasEntry) log(`[theme:dev] ${name}: WARNING - theme entry not found in build output`);
    }
  }

  return () => {
    for (const stop of stops) stop();
  };
}
