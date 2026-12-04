// @oktis-works/cms - Resolve how to launch a project application
//
// `okcms start` used to spawn `bunx @oktis-works/api`, which downloads the
// latest published version when the package is not installed and always hits
// the registry when it is. That defeats the project's lockfile: the four apps
// could run versions that differ from each other and from the installed core,
// and a production restart stopped working during an npm outage.
//
// The command is resolved from the project's own `node_modules` instead. Only
// when the package genuinely is not installed does it fall back to `bunx`, and
// it says so loudly.

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

export interface ResolvedAppCommand {
  command: string;
  args: string[];
  /** The entry point came from the project's own `node_modules`. */
  local: boolean;
  /** Why the local resolution failed (only set when `local` is false). */
  reason?: string;
  /** Human-readable command, for logs. */
  label: string;
}

/** `<root>/node_modules/<@scope/name>/package.json` */
export function installedManifestPath(root: string, pkg: string): string {
  return join(root, 'node_modules', ...pkg.split('/'), 'package.json');
}

/** First entry point declared by the package (`bin`, then `main`). */
function entryOf(manifest: Record<string, unknown>): string | null {
  const bin = manifest['bin'];
  if (typeof bin === 'string' && bin.length > 0) return bin;
  if (bin && typeof bin === 'object') {
    const values = Object.values(bin as Record<string, unknown>).filter(
      (value): value is string => typeof value === 'string' && value.length > 0
    );
    if (values.length > 0) return values[0]!;
  }
  const main = manifest['main'];
  if (typeof main === 'string' && main.length > 0) return main;
  return null;
}

/**
 * Resolves the command that runs `pkg` from the project installation.
 *
 * @param root project root (the directory holding `node_modules`)
 * @param pkg published package name
 * @param runtime interpreter used for the resolved entry (default `bun`)
 * @param preferredEntry package-relative entry to run instead of `bin`/`main`
 *   (a package may declare a CLI as `main` and keep its server elsewhere)
 */
export function resolveAppCommand(
  root: string,
  pkg: string,
  runtime = 'bun',
  preferredEntry?: string
): ResolvedAppCommand {
  const manifestPath = installedManifestPath(root, pkg);
  if (!existsSync(manifestPath)) {
    return {
      command: 'bunx',
      args: [pkg],
      local: false,
      reason: `${pkg} is not installed in ${join(root, 'node_modules')}`,
      label: `bunx ${pkg}`,
    };
  }

  let manifest: Record<string, unknown>;
  try {
    manifest = JSON.parse(readFileSync(manifestPath, 'utf-8')) as Record<string, unknown>;
  } catch (error) {
    return {
      command: 'bunx',
      args: [pkg],
      local: false,
      reason: `cannot read ${manifestPath}: ${error instanceof Error ? error.message : String(error)}`,
      label: `bunx ${pkg}`,
    };
  }

  const preferred = preferredEntry ? join(dirname(manifestPath), preferredEntry) : null;
  if (preferred && existsSync(preferred)) {
    return { command: runtime, args: [preferred], local: true, label: `${runtime} ${preferred}` };
  }

  const entry = entryOf(manifest);
  if (!entry) {
    return {
      command: 'bunx',
      args: [pkg],
      local: false,
      reason: `${pkg} declares no bin/main entry`,
      label: `bunx ${pkg}`,
    };
  }

  const absolute = join(dirname(manifestPath), entry);
  if (!existsSync(absolute)) {
    return {
      command: 'bunx',
      args: [pkg],
      local: false,
      reason: `${pkg} entry ${absolute} does not exist (run the install step again)`,
      label: `bunx ${pkg}`,
    };
  }

  return { command: runtime, args: [absolute], local: true, label: `${runtime} ${absolute}` };
}
