// @oktis-works/cms - Static files served by the single-process server
//
// The Admin SPA is built by Vite to `packages/cms/dist/admin` (HTML + hashed
// assets). The public theme artifacts are built inside the operator's
// `themes/<name>/dist`. Neither is part of the API, but both are served by the
// same Hono process: without these routes `/admin` fell through to the web
// renderer and answered 404, and every `/themes/<name>/dist/*.css` link in the
// rendered page was dead.
//
// Path resolution is intentionally strict: every request is resolved against a
// known root and rejected when it escapes that root, so a request such as
// `/admin/../../.env` cannot read arbitrary files.

import { readFileSync, statSync } from 'node:fs';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { Context } from 'hono';

import { resolveExtensionDirectory } from '../modules/extensions/project-directories.js';
import { contentTypeForAsset, resolveThemeAssetPath } from '../modules/web/rendering.js';

/** Directory of this module (`src/server/http` or `dist/server/http`). */
const MODULE_DIR = fileURLToPath(new URL('.', import.meta.url));

/**
 * Resolves the built Admin directory.
 *
 * Both the TypeScript source (`packages/cms/src/server/http`) and the compiled
 * file (`packages/cms/dist/server/http`) sit three levels below the package
 * root, so `../../../dist/admin` points at `packages/cms/dist/admin` in both
 * cases. The explicit/cwd fallbacks keep the CLI working when the package is
 * installed through a symlink or a different layout.
 */
export function resolveAdminDistDir(explicit?: string): string | null {
  const candidates = [
    explicit,
    resolve(MODULE_DIR, '../../../dist/admin'),
    resolve(process.cwd(), 'dist/admin'),
    resolve(process.cwd(), 'node_modules/@oktis-works/cms/dist/admin'),
  ].filter((candidate): candidate is string => typeof candidate === 'string' && candidate.length > 0);

  for (const candidate of candidates) {
    if (isFile(join(candidate, 'index.html'))) return candidate;
  }
  return null;
}

function isFile(path: string): boolean {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}

/** Resolves `relative` under `root`, returning null when it escapes the root. */
export function safeResolve(root: string, relative: string): string | null {
  const target = resolve(root, relative);
  if (target !== root && !target.startsWith(root + sep)) return null;
  return target;
}

export function sendFile(c: Context, file: string, immutable: boolean): Response | Promise<Response> {
  const data = readFileSync(file);
  const body = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
  return c.body(body, 200, {
    'Content-Type': contentTypeForAsset(file),
    'Cache-Control': immutable
      ? 'public, max-age=31536000, immutable'
      : 'no-cache',
  });
}

/** Serve the Admin's own favicon (separate from theme favicons). */
export function serveAdminFavicon(c: Context): Response | Promise<Response> {
  const distDir = resolveAdminDistDir();
  if (!distDir) {
    return c.text('Admin build not found — run `bun run build` and restart the server', 503);
  }
  return sendFile(c, join(distDir, 'favicon.svg'), false);
}

/**
 * GET /admin and GET /admin/* — the pre-built Admin SPA.
 *
 * `/admin` redirects to `/admin/` so the SPA's relative router base and the
 * Vite asset URLs stay canonical. A missing file under `assets/` returns 404
 * instead of index.html: answering a JavaScript request with HTML turns a
 * stale bundle into a syntax error that hides the real problem.
 */
export function serveAdminStatic(
  c: Context,
  distDir = resolveAdminDistDir()
): Response | Promise<Response> {
  if (c.req.path === '/admin') return c.redirect('/admin/', 308);
  if (!distDir) {
    return c.text('Admin build not found — run `bun run build` and restart the server', 503);
  }

  const relative = c.req.path.replace(/^\/admin\//, '');
  if (relative !== '') {
    const target = safeResolve(distDir, relative);
    if (target && isFile(target)) return sendFile(c, target, relative.startsWith('assets/'));
    if (relative.startsWith('assets/') || extname(relative) !== '') return c.notFound();
  }

  return sendFile(c, join(distDir, 'index.html'), false);
}

/**
 * GET /themes/<theme>/<path> — compiled theme assets (`dist/` and `public/`).
 *
 * `resolveThemeAssetPath` already enforces the theme-name allow-list and the
 * realpath/traversal guards; this handler only decodes the URL and serves the
 * resolved file with the correct content type.
 */
export function serveThemeStatic(
  c: Context,
  themesRoot = resolveExtensionDirectory('theme')
): Response | Promise<Response> {
  const match = /^\/themes\/([^/]+)\/(.+)$/.exec(c.req.path);
  if (!match) return c.notFound();

  let themeName: string;
  let relative: string;
  try {
    themeName = decodeURIComponent(match[1]!);
    relative = decodeURIComponent(match[2]!);
  } catch {
    return c.notFound();
  }

  const file = resolveThemeAssetPath(themesRoot, themeName, relative);
  if (!file) return c.notFound();

  try {
    return sendFile(c, file, Boolean(c.req.query('v')));
  } catch {
    return c.notFound();
  }
}
