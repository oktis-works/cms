// @oktis-works/theme-builder - Artifact helpers

import { renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { computeThemeBuildId } from '../../server/modules/themes/runtime/index.js';
import type { ThemeBuildManifest } from '../../server/modules/themes/runtime/index.js';
import type { ThemeManifest, ThemeRenderEngine } from '../../sdk/theme/index.js';

export { THEME_BUILDER_VERSION } from '../../server/modules/themes/runtime/index.js';

/** Stable content hash of the theme sources + render config + builder version. */
export const computeBuildId = computeThemeBuildId;

/** Writes `dist/theme-build.json` atomically (temp file + rename). */
export function writeThemeBuild(themeDir: string, build: ThemeBuildManifest): void {
  const target = join(themeDir, 'dist', 'theme-build.json');
  const temp = `${target}.tmp`;
  writeFileSync(temp, `${JSON.stringify(build, null, 2)}\n`, 'utf-8');
  renameSync(temp, target);
}

export function engineOf(manifest: ThemeManifest): ThemeRenderEngine {
  const engine = manifest.render?.engine;
  if (engine !== 'react' && engine !== 'solid') {
    throw new Error(`Invalid theme render engine: ${engine}. Must be 'react' or 'solid'.`);
  }
  return engine;
}
