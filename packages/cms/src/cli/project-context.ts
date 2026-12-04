// @oktis-works/cms - Project context contract
//
// Every application process (api, admin, web, worker) needs the same three
// facts: where the project root is, where its extensions live, and which
// runtime paths belong to it. Resolving that independently from each process's
// `cwd` makes the system work only by accident — the monorepo works because the
// repository root happens to be the project root too.
//
// This module is the single source of truth. `okcms start` resolves a context
// once and passes it to every child through the environment; the apps read it
// back with `resolveProjectRoot()`.

import { existsSync, readFileSync } from 'node:fs';
import { isAbsolute, join, resolve } from 'node:path';

import { defaultProjectConfig, DEFAULT_CONFIG_FILENAME, type ProjectConfig } from './project-config.js';

export interface ProjectContext {
  root: string;
  name: string;
  themesDir: string;
  pluginsDir: string;
  /** Media root (filesystem) for the local storage driver. */
  uploadDir: string;
  storage: { driver: string; localPath: string };
  ports: { api: number; admin: number; web: number };
}

export interface ProjectContextOptions {
  /** Directory used to resolve a relative `root`. Default: `process.cwd()`. */
  cwd?: string;
  /** Explicit project root (CLI flag). Falls back to `OKCMS_PROJECT_DIR`. */
  root?: string;
}

/**
 * Resolves the project root without reading any project file.
 *
 * Order: explicit option → `OKCMS_PROJECT_DIR` → `cwd`. A relative value is
 * resolved against `cwd`, so `OKCMS_PROJECT_DIR=.` and `--project-dir ..` work.
 */
export function resolveProjectRoot(options: ProjectContextOptions = {}): string {
  const cwd = resolve(options.cwd ?? process.cwd());
  const explicit = (options.root ?? process.env['OKCMS_PROJECT_DIR'] ?? '').trim();
  if (explicit.length === 0) return cwd;
  return isAbsolute(explicit) ? resolve(explicit) : resolve(cwd, explicit);
}

/**
 * True when the directory is an OkCMS project installed from npm (it declares
 * the packages it runs). Used to refuse starting with guessed defaults instead
 * of the project's own configuration.
 */
export function isScaffoldedProject(root: string): boolean {
  const manifestPath = join(root, 'package.json');
  if (!existsSync(manifestPath)) return false;
  try {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf-8')) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const names = [
      ...Object.keys(manifest.dependencies ?? {}),
      ...Object.keys(manifest.devDependencies ?? {}),
    ];
    return names.some((name) => name.startsWith('@oktis-works/') || name === 'create-okcms');
  } catch {
    return false;
  }
}

/** Reads the project config, or returns null when the file does not exist. */
function readConfigFile(root: string, log?: (message: string) => void): Partial<ProjectConfig> | null {
  const configPath = join(root, DEFAULT_CONFIG_FILENAME);
  if (!existsSync(configPath)) return null;
  try {
    return JSON.parse(readFileSync(configPath, 'utf-8')) as Partial<ProjectConfig>;
  } catch (error) {
    throw new Error(
      `Invalid config at ${configPath}: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

function resolveFromRoot(root: string, value: string | undefined, fallback: string): string {
  const candidate = (value ?? '').trim() || fallback;
  return isAbsolute(candidate) ? resolve(candidate) : resolve(root, candidate);
}

/**
 * Loads the project context.
 *
 * A directory that declares the OkCMS packages but has no `okcms.config.json`
 * is a broken project: starting with defaults would serve the wrong themes and
 * the wrong storage silently, so it throws instead. A directory that is not a
 * project at all (plain folder, monorepo root with its own config) keeps the
 * documented defaults, with a warning that names the resolved path.
 */
export function loadProjectContext(
  options: ProjectContextOptions & { log?: (message: string) => void } = {}
): ProjectContext {
  const root = resolveProjectRoot(options);
  const log = options.log ?? ((message: string) => console.warn(message));
  const raw = readConfigFile(root, log);

  if (!raw && isScaffoldedProject(root)) {
    throw new Error(
      `[okcms] ${DEFAULT_CONFIG_FILENAME} not found at ${join(root, DEFAULT_CONFIG_FILENAME)}. ` +
        `Run the command from the project root, pass --project-dir, or set OKCMS_PROJECT_DIR.`
    );
  }
  if (!raw) {
    log(`[okcms] ${DEFAULT_CONFIG_FILENAME} not found at ${join(root, DEFAULT_CONFIG_FILENAME)} — using defaults`);
  }

  const defaults = defaultProjectConfig(raw?.name);
  const storage = { ...defaults.storage, ...(raw?.storage ?? {}) };
  const ports = { ...defaults.ports, ...(raw?.ports ?? {}) };

  return {
    root,
    name: raw?.name ?? defaults.name,
    themesDir: resolveFromRoot(root, raw?.themesDir, defaults.themesDir),
    pluginsDir: resolveFromRoot(root, raw?.pluginsDir, defaults.pluginsDir),
    uploadDir: resolveFromRoot(
      root,
      process.env['UPLOAD_DIR'] || storage.localPath,
      '.data/storage'
    ),
    storage: {
      driver: storage.driver ?? 'local',
      localPath: storage.localPath ?? '.data/storage',
    },
    ports: {
      api: Number(ports.api ?? 3000),
      admin: Number(ports.admin ?? 3011),
      web: Number(ports.web ?? 3001),
    },
  };
}

/**
 * Environment that every application process must receive.
 *
 * `OKCMS_PROJECT_DIR` is the anchor the apps fall back to when their `cwd` is
 * not the project root; the two extension directories are passed explicitly so
 * no process has to re-derive them from configuration.
 */
export function projectEnv(
  context: ProjectContext,
  extra: Record<string, string | undefined> = {}
): Record<string, string> {
  const env: Record<string, string> = {
    OKCMS_PROJECT_DIR: context.root,
    OKCMS_THEMES_DIR: context.themesDir,
    OKCMS_PLUGINS_DIR: context.pluginsDir,
    UPLOAD_DIR: context.uploadDir,
    NODE_ENV: process.env['NODE_ENV'] ?? 'development',
  };
  for (const [key, value] of Object.entries(extra)) {
    if (typeof value === 'string' && value.length > 0) env[key] = value;
  }
  return env;
}
