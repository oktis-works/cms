// @oktis-works/theme-runtime - Compiled theme artifacts (React/Solid)
//
// A compiled theme is discovered exclusively through `dist/theme-build.json`.
// The runtime never knows which framework produced the server bundle: it
// imports the artifact, calls `render(templateKey, data, ctx, sdk)` and validates
// the returned shape. Framework code stays in the theme build.

import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { isAbsolute, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import type {
  ThemePageData,
  ThemeRenderContext,
  ThemeRenderEngine,
  ThemeRenderOutput,
  ThemeServerModule,
  ThemeSdkBridge,
} from '../../../../sdk/theme/index.js';
import { createEmptyThemeSdkBridge } from '../../../../sdk/theme/index.js';

export const THEME_BUILD_SCHEMA_VERSION = 2;

export interface ThemeBuildManifest {
  schemaVersion: number;
  engine: ThemeRenderEngine;
  apiVersion: number;
  buildId: string;
  builtAt?: string;
  entry: string;
  templates: string[];
  client: Record<string, string>;
  styles: string[];
  hydration: 'none' | 'islands';
}

const VALID_ENGINES: readonly ThemeRenderEngine[] = ['react', 'solid'];

/** Resolves a theme-relative path, rejecting anything that escapes the theme. */
export function safeThemePath(themeDir: string, relativePath: string): string | null {
  if (!relativePath || typeof relativePath !== 'string') return null;
  if (relativePath.includes('..') || relativePath.includes('\\') || relativePath.includes('://')) return null;
  if (isAbsolute(relativePath) || relativePath.startsWith('/') || relativePath.startsWith('~')) return null;

  const root = resolve(themeDir);
  const target = resolve(root, relativePath);
  if (target !== root && !target.startsWith(root + sep)) return null;
  return target;
}

const artifactCache = new Map<string, { mtimeMs: number; build: ThemeBuildManifest | null }>();

/**
 * Reads `dist/theme-build.json`; returns null when absent or invalid JSON.
 * The parse result is cached by mtime, so warm requests do not re-read/parse
 * the artifact while a rebuild (new mtime) is picked up immediately.
 */
export function readThemeBuild(themeDir: string): ThemeBuildManifest | null {
  const file = join(themeDir, 'dist', 'theme-build.json');
  if (!existsSync(file)) {
    artifactCache.delete(file);
    return null;
  }
  try {
    const mtimeMs = statSync(file).mtimeMs;
    const cached = artifactCache.get(file);
    if (cached && cached.mtimeMs === mtimeMs) return cached.build;
    const parsed = JSON.parse(readFileSync(file, 'utf-8')) as Partial<ThemeBuildManifest>;
    const build = !parsed || typeof parsed !== 'object' || Array.isArray(parsed)
      ? null
      : (parsed as ThemeBuildManifest);
    artifactCache.set(file, { mtimeMs, build });
    return build;
  } catch {
    artifactCache.delete(file);
    return null;
  }
}

/** Structural + filesystem validation for an artifact. */
export function validateThemeBuild(
  themeDir: string,
  build: ThemeBuildManifest,
  expectedEngine?: ThemeRenderEngine
): string[] {
  const issues: string[] = [];

  if (build.schemaVersion !== THEME_BUILD_SCHEMA_VERSION) {
    issues.push(`unsupported theme build schemaVersion: ${String(build.schemaVersion)}`);
  }
  if (!VALID_ENGINES.includes(build.engine)) {
    issues.push(`invalid theme build engine: ${String(build.engine)}`);
  }
  if (expectedEngine && build.engine !== expectedEngine) {
    issues.push(`theme build engine "${build.engine}" does not match theme.json engine "${expectedEngine}"`);
  }
  if (build.apiVersion !== 2) {
    issues.push(`unsupported theme build apiVersion: ${String(build.apiVersion)}`);
  }
  if (build.hydration !== 'none' && build.hydration !== 'islands') {
    issues.push(`invalid theme build hydration: ${String(build.hydration)}`);
  }
  if (typeof build.buildId !== 'string' || build.buildId.length === 0) {
    issues.push('theme build is missing buildId');
  }
  if (!Array.isArray(build.templates) || build.templates.some((key) => typeof key !== 'string' || !key)) {
    issues.push('theme build templates must be a non-empty string array');
  } else if (new Set(build.templates).size !== build.templates.length) {
    issues.push('theme build templates contains duplicates');
  }
  if (!Array.isArray(build.styles) || build.styles.some((style) => typeof style !== 'string')) {
    issues.push('theme build styles must be a string array');
  }
  if (!build.client || typeof build.client !== 'object' || Array.isArray(build.client)) {
    issues.push('theme build client must be an object');
  }

  const entry = safeThemePath(themeDir, build.entry);
  if (!entry) {
    issues.push('theme build entry escapes the theme directory');
  } else if (!existsSync(entry) || !statSync(entry).isFile()) {
    issues.push(`theme build entry does not exist: ${build.entry}`);
  } else {
    const root = realpathSync(resolve(themeDir));
    const realEntry = realpathSync(entry);
    if (realEntry !== root && !realEntry.startsWith(root + sep)) {
      issues.push('theme build entry resolves outside the theme directory');
    }
  }

  for (const style of Array.isArray(build.styles) ? build.styles : []) {
    const stylePath = safeThemePath(themeDir, style);
    if (!stylePath) {
      issues.push(`theme build style escapes the theme directory: ${style}`);
    } else if (!existsSync(stylePath) || !statSync(stylePath).isFile()) {
      issues.push(`theme build style does not exist: ${style}`);
    } else {
      const root = realpathSync(resolve(themeDir));
      const realStyle = realpathSync(stylePath);
      if (realStyle !== root && !realStyle.startsWith(root + sep)) {
        issues.push(`theme build style resolves outside the theme directory: ${style}`);
      }
    }
  }
  const clientAssets =
    build.client && typeof build.client === 'object' && !Array.isArray(build.client)
      ? Object.values(build.client)
      : [];
  for (const client of clientAssets) {
    if (typeof client !== 'string') continue;
    const clientPath = safeThemePath(themeDir, client);
    if (!clientPath) {
      issues.push(`theme build client asset escapes the theme directory: ${client}`);
    } else if (!existsSync(clientPath) || !statSync(clientPath).isFile()) {
      issues.push(`theme build client asset does not exist: ${client}`);
    } else {
      const root = realpathSync(resolve(themeDir));
      const realClient = realpathSync(clientPath);
      if (realClient !== root && !realClient.startsWith(root + sep)) {
        issues.push(`theme build client asset resolves outside the theme directory: ${client}`);
      }
    }
  }
  if (build.hydration === 'islands' && !build.client?.['main']) {
    issues.push('theme build hydration "islands" requires client.main');
  }

  return issues;
}

const moduleCache = new Map<string, ThemeServerModule>();
const MAX_COMPILED_THEME_CACHE_ENTRIES = 8;

/** Clears the compiled module cache (tests and hot activation). */
export function clearCompiledThemeCache(): void {
  moduleCache.clear();
  artifactCache.clear();
}

/**
 * Imports the server entry once per theme + buildId. The query string busts
 * Node's ESM cache when a theme is rebuilt in place.
 */
export async function importCompiledTheme(
  themeDir: string,
  build: ThemeBuildManifest
): Promise<ThemeServerModule> {
  const entry = safeThemePath(themeDir, build.entry);
  if (!entry) {
    throw new Error(`Theme build entry escapes the theme directory: ${build.entry}`);
  }
  const cacheKey = `${realpathSync(resolve(themeDir))}::${build.buildId}`;
  const cached = moduleCache.get(cacheKey);
  if (cached) {
    moduleCache.delete(cacheKey);
    moduleCache.set(cacheKey, cached);
    return cached;
  }

  const module = (await import(`${pathToFileURL(entry).href}?v=${encodeURIComponent(build.buildId)}`)) as Partial<ThemeServerModule>;
  if (typeof module.render !== 'function') {
    throw new Error(`Theme server entry does not export render(): ${build.entry}`);
  }
  moduleCache.delete(cacheKey);
  moduleCache.set(cacheKey, module as ThemeServerModule);
  while (moduleCache.size > MAX_COMPILED_THEME_CACHE_ENTRIES) {
    const oldest = moduleCache.keys().next().value as string | undefined;
    if (!oldest) break;
    moduleCache.delete(oldest);
  }
  return module as ThemeServerModule;
}

function safeAssetList(values: unknown, field: string, themeDir: string): string[] {
  if (values === undefined) return [];
  if (!Array.isArray(values) || values.some((value) => typeof value !== 'string')) {
    throw new Error(`Theme render output ${field} must be a string array`);
  }
  for (const value of values) {
    if (
      value.includes('..') ||
      value.includes('\\') ||
      value.includes('://') ||
      value.startsWith('/') ||
      value.startsWith('~')
    ) {
      throw new Error(`Theme render output ${field} contains an unsafe path: ${value}`);
    }
    const target = safeThemePath(themeDir, value);
    if (!target || !existsSync(target) || !statSync(target).isFile()) {
      throw new Error(`Theme render output ${field} references a missing file: ${value}`);
    }
    const root = realpathSync(resolve(themeDir));
    const realTarget = realpathSync(target);
    if (realTarget !== root && !realTarget.startsWith(root + sep)) {
      throw new Error(`Theme render output ${field} resolves outside the theme directory: ${value}`);
    }
  }
  return values as string[];
}

export interface RenderCompiledThemeInput {
  themeDir: string;
  build: ThemeBuildManifest;
  templateKey: string;
  data: ThemePageData;
  record: Record<string, unknown>;
  context: ThemeRenderContext;
  sdk?: ThemeSdkBridge;
  /** True when the surrounding runtime will inject inherited or automatic assets. */
  automaticAssets?: boolean;
}

/**
 * Renders a compiled theme through the explicit request-scoped SDK bridge.
 * The host never relies on a duplicated SDK singleton inside the theme bundle.
 */
export async function renderCompiledTheme(input: RenderCompiledThemeInput): Promise<ThemeRenderOutput> {
  const module = await importCompiledTheme(input.themeDir, input.build);
  const sdk = input.sdk ?? createEmptyThemeSdkBridge({
    tenantId: input.context.tenant,
    url: input.context.url,
  });
  const output = await module.render(input.templateKey, input.data, input.context, sdk);

  if (!output || typeof output !== 'object' || typeof output.html !== 'string') {
    throw new Error(`Theme render() must return { html: string } (template: ${input.templateKey})`);
  }
  const fullDocument = /<html\b|<!doctype\b/i.test(output.html);
  if (fullDocument && (
    input.build.hydration === 'islands' ||
    input.automaticAssets === true ||
    Boolean(output.head) ||
    input.build.styles.length > 0 ||
    (Array.isArray(output.styles) && output.styles.length > 0) ||
    (Array.isArray(output.scripts) && output.scripts.length > 0)
  )) {
    throw new Error(
      `Theme render() returned a full document while hydration or automatic theme assets are enabled (template: ${input.templateKey})`
    );
  }

  return {
    html: output.html,
    ...(typeof output.head === 'string' ? { head: output.head } : {}),
    styles: safeAssetList(output.styles, 'styles', input.themeDir),
    scripts: safeAssetList(output.scripts, 'scripts', input.themeDir),
  };
}
