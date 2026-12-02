// @oktis-works/cms - Project Scaffolding

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { defaultProjectConfig, DEFAULT_CONFIG_FILENAME } from './project-config.js';
import { DEPLOY_GITIGNORE } from './assets.js';
import { DEFAULT_THEME_FILES, DEFAULT_THEME_BINARY_FILES, isBinaryThemeAsset } from './theme-assets.js';
import { writeDeployAssets } from './bluegreen.js';
import { DEFAULT_DOCS_LANG, docsLangLabel, pluginDoc, projectReadme, providerMatrixDoc, themeDoc } from './scaffold-docs.js';
import type { DocsLang } from './scaffold-docs.js';
import { getLatestVersion } from './npm-registry.js';
import { APP_VERSIONS } from './generated/app-versions.js';
import { style, symbol } from './prompt.js';
import { generateJwtKeysValue } from './jwt-keys.js';
import { ENV_FIELDS, ENV_SECTIONS } from './env-schema.js';

/**
 * Resolves the directory holding the REAL default theme (`themes/default`).
 *
 * Candidates, first existing wins:
 *
 *  1. `<pkg>/dist/themes/default` — the published package layout.
 *     `import.meta.url` already lives inside `dist/`, and
 *     `scripts/copy-theme-assets.mjs` copies the monorepo theme there at
 *     build time. This is the only candidate that exists under `bunx`;
 *     looking one level ABOVE `dist/` (the old `'..'` path) never resolved
 *     and silently dropped every scaffolded project onto the embedded
 *     fallback — a theme that was no longer the monorepo's.
 *  2. `<pkg>/themes/default` — same layout if the directory is ever shipped
 *     outside `dist/`.
 *  3. `<monorepo>/themes/default` — local development (running from
 *     `packages/cli/src` or `packages/cli/dist`).
 *
 * `fromDir` exists so tests can simulate any install layout.
 *
 * @returns the theme directory, or null when none resolves (the caller then
 * falls back to the generated strings in `theme-assets.ts`).
 */
export function getThemeAssetDir(
  fromDir: string = dirname(fileURLToPath(import.meta.url))
): string | null {
  const candidates = [
    join(fromDir, 'themes', 'default'),
    join(fromDir, '..', 'themes', 'default'),
    join(fromDir, '..', '..', '..', 'themes', 'default'),
  ];
  return candidates.find((dir) => existsSync(dir)) ?? null;
}

/** Resolves the bundled Mermaid example plugin used by `init`. */
export function getMermaidPluginAssetDir(
  fromDir: string = dirname(fileURLToPath(import.meta.url))
): string | null {
  const candidates = [
    join(fromDir, 'plugins', 'mermaid-field'),
    join(fromDir, '..', 'plugins', 'mermaid-field'),
    join(fromDir, '..', '..', '..', 'plugins', 'mermaid-field'),
  ];
  return candidates.find((dir) => existsSync(join(dir, 'manifest.json'))) ?? null;
}

/**
 * Read every file of a theme directory recursively (used by `init` when a real
 * theme directory resolves). Exported for the parity test.
 */
export async function readThemeFiles(dir: string, prefix = ''): Promise<Map<string, string | Buffer>> {
  const { readdir, stat } = await import('node:fs/promises');
  const files = new Map<string, string | Buffer>();
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = join(dir, entry.name);
    // Use stat to correctly identify directories, including symlinks to directories
    const entryStat = await stat(full);
    if (entryStat.isDirectory()) {
      // Skip node_modules directory - it is not part of the theme source
      if (entry.name === 'node_modules') {
        continue;
      }
      // For dist directory, only include theme.css (the built stylesheet)
      if (entry.name === 'dist') {
        const distThemeCss = join(full, 'theme.css');
        try {
          const distStat = await stat(distThemeCss);
          if (distStat.isFile()) {
            files.set(`${prefix}dist/theme.css`, readFileSync(distThemeCss));
          }
        } catch {
          // dist/theme.css doesn't exist, skip
        }
        continue;
      }
      const sub = await readThemeFiles(full, `${prefix}${entry.name}/`);
      for (const [relative, content] of sub) {
        files.set(relative, content);
      }
    } else {
      // Classification comes from the generated binary map, so the disk copy
      // and the embedded fallback write every file the same way.
      const relative = `${prefix}${entry.name}`;
      files.set(relative, isBinaryThemeAsset(relative) ? readFileSync(full) : await readFile(full, 'utf-8'));
    }
  }
  return files;
}

/** Read every text file in a bundled plugin directory recursively. */
export async function readPluginFiles(dir: string, prefix = ''): Promise<Map<string, string>> {
  const { readdir } = await import('node:fs/promises');
  const files = new Map<string, string>();
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      const nested = await readPluginFiles(full, `${prefix}${entry.name}/`);
      for (const [relative, content] of nested) files.set(relative, content);
    } else {
      files.set(`${prefix}${entry.name}`, await readFile(full, 'utf-8'));
    }
  }
  return files;
}

/**
 * Theme files when no real theme directory resolves: the generated strings
 * (same source — `themes/default/` — embedded by the build).
 */
function embeddedThemeFiles(): Map<string, string | Buffer> {
  const files = new Map<string, string | Buffer>();
  for (const [relative, content] of Object.entries(DEFAULT_THEME_FILES)) {
    files.set(relative, content);
  }
  for (const [relative, base64] of Object.entries(DEFAULT_THEME_BINARY_FILES)) {
    files.set(relative, Buffer.from(base64, 'base64'));
  }
  return files;
}

/**
 * Completes a bundled theme directory with generated assets that are required
 * by its manifest but were omitted from an older or incomplete package.
 *
 * Published CLI packages contain both a real theme directory and an embedded
 * snapshot. Prefer the real files, but use the snapshot for the declared style
 * output so `okcms init` never creates a theme that fails synchronization.
 */
export function ensureThemeStyleAssets(themeFiles: Map<string, string | Buffer>): Map<string, string | Buffer> {
  const manifestText = themeFiles.get('theme.json');
  if (typeof manifestText !== 'string') return themeFiles;

  let manifest: unknown;
  try {
    manifest = JSON.parse(manifestText);
  } catch {
    return themeFiles;
  }

  if (!manifest || typeof manifest !== 'object') return themeFiles;
  const stylesConfig = (manifest as { stylesConfig?: unknown }).stylesConfig;
  if (!stylesConfig || typeof stylesConfig !== 'object') return themeFiles;
  const output = (stylesConfig as { output?: unknown }).output;
  if (typeof output !== 'string' || themeFiles.has(output)) return themeFiles;

  const fallback = DEFAULT_THEME_FILES[output];
  if (fallback !== undefined) themeFiles.set(output, fallback);
  return themeFiles;
}

/** Normaliza o nome do projeto para um npm name válido (slug). */
export function toPackageName(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9._~-]+/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '');
  return slug.length > 0 ? slug : 'okcms-project';
}

/**
 * Range que o projeto usa para cada pacote do OkCMS (apps + core +
 * plugin-runtime + a própria CLI), ancorado na versão REAL publicada do
 * pacote — npm primeiro; fallback = `APP_VERSIONS`, capturado dos manifests
 * no build.
 *
 * Por que a âncora NÃO é a versão da CLI (bug histórico do ETARGET): os
 * pacotes são versionados de forma independente (plugin-runtime parado em
 * 0.7.0 enquanto a CLI andou para 0.11.x) e a janela derivada da CLI não
 * encontrava nada — ETARGET em todo `okcms init`.
 *
 * A janela cobre o anchor e um minor abaixo em 0.x — então um map um minor
 * À FRENTE do registry (publish parcial) ainda resolve. A partir de 1.x
 * vira `>=MAJOR.0.0 <(MAJOR+1).0.0`.
 */
export function appRangeFor(version: string): string {
  const [rawMajor, rawMinor] = version.split('.');
  const major = Number(rawMajor);
  const minor = Number(rawMinor);
  if (!Number.isInteger(major) || !Number.isInteger(minor) || major < 0 || minor < 0) {
    // versão ilegível → cai no comportamento histórico em vez de quebrar o init
    return `^${version}`;
  }
  if (major > 0) return `>=${major}.0.0 <${major + 1}.0.0`;
  const lower = minor > 0 ? minor - 1 : 0;
  return `>=0.${lower}.0 <0.${minor + 1}.0`;
}

/**
 * Packages written into the scaffolded project's package.json.
 *
 * The theme toolchain is part of this list on purpose: the CLI imports
 * `@oktis-works/theme-builder` at runtime and the default theme needs
 * `@oktis-works/theme-sdk`, so relying on hoisting of the CLI's transitive
 * dependencies made `okcms theme:build` fail in any install layout that does
 * not hoist (pnpm, nested npm). The project declares what it uses.
 */
export const APP_PACKAGES = [
  '@oktis-works/api',
  '@oktis-works/admin',
  '@oktis-works/web',
  '@oktis-works/worker',
  '@oktis-works/core',
  '@oktis-works/plugin-runtime',
  '@oktis-works/theme-builder',
  '@oktis-works/theme-runtime',
  '@oktis-works/theme-sdk',
] as const;

/**
 * devDependency: the unscoped CLI wrapper — the package that actually ships
 * the `okcms` binary (`"bin": { "okcms": ... }`). It is versioned
 * independently from the product (`create-okcms` is on 1.x while
 * `@oktis-works/cms` is on 2.x), so its range MUST be anchored on its own
 * published version.
 *
 * Anchoring it on the product version wrote `>=2.0.0 <3.0.0`, a range that
 * does not exist on npm: `bun install` aborted with ETARGET, no
 * `node_modules/.bin/okcms` was ever linked, and every scaffolded project
 * failed with `okcms: command not found` on `bun run menu`.
 */
const CLI_WRAPPER_PACKAGE = 'create-okcms';

/**
 * Resolves the install range for every scaffolded package INDEPENDENTLY:
 * anchored on the version actually published on npm (`getLatestVersion`),
 * falling back to the build-time `APP_VERSIONS` map when the registry is
 * unreachable. The window (anchor + one minor back in 0.x) tolerates the map
 * running one minor AHEAD of the registry (partial publish) — never the
 * opposite, which is what made the CLI-anchored window ETARGET.
 */
export async function resolveAppRanges(
  resolveLatest: (name: string) => Promise<string | null> = getLatestVersion
): Promise<Record<string, string>> {
  const names = [...APP_PACKAGES, CLI_WRAPPER_PACKAGE];
  const entries = await Promise.all(
    names.map(async (name) => {
      const latest = await resolveLatest(name);
      const anchor = latest ?? APP_VERSIONS[name];
      return { name, range: anchor ? appRangeFor(anchor) : '*', fromRegistry: latest !== null };
    })
  );

  const misses = entries.filter((entry) => !entry.fromRegistry).length;
  if (misses > 0) {
    console.log(
      `[scaffold] npm lookup missed ${misses}/${names.length} package(s) — using bundled versions`
    );
  }

  return Object.fromEntries(entries.map(({ name, range }) => [name, range]));
}

/**
 * Gera o conteúdo do `.env.example` a partir do catálogo `ENV_FIELDS`/`ENV_SECTIONS`.
 *
 * Fonte única de verdade: `packages/cli/src/env-schema.ts`. Isso garante que
 * o arquivo de exemplo gerado pelo `okcms init` esteja sempre sincronizado com
 * os campos que o wizard (`okcms config`, `okcms menu → env`) e o `fillMissingEnv`
 * (`okcms dev`) reconhecem.
 *
 * @param provider - DB_ENGINE usado no projeto (ex.: 'postgres').
 * @param config - Config do projeto (para portas api/admin/web).
 * @param dbPort - Porta do banco de dados.
 * @param dbUser - Usuário do banco de dados.
 */
function generateEnvExampleFromSchema(
  provider: string,
  config: { ports: { api: number; admin: number; web: number } },
  dbPort: string,
  dbUser: string
): string {
  const out: string[] = [];
  const push = (line: string) => out.push(line);

  push('# OkCMS');
  push('#');
  push('# Database connection — pick ONE format:');
  push('# (a) separate variables (default, used below):');
  push('DB_ENGINE=' + provider);
  push('DB_HOST=localhost');
  push('DB_PORT=' + dbPort);
  push('DB_NAME=okcms');
  push('DB_USER=' + dbUser);
  push('DB_PASSWORD=');
  push('# (b) single URL — takes precedence over the DB_* above:');
  const dbUrlDefault = provider === 'postgres'
    ? 'postgresql://postgres:password@localhost:5432/okcms'
    : provider + '://okcms:password@localhost:3306/okcms';
  push('# DATABASE_URL=' + dbUrlDefault);
  push('');

  // Redis
  push('# Redis (cache + worker queues)');
  push('REDIS_HOST=localhost');
  push('REDIS_PORT=6379');
  push('REDIS_PASSWORD=');
  push('REDIS_DB=0');
  push('');

  // Storage
  push('# Storage (local | s3)');
  push('STORAGE_DRIVER=local');
  push('STORAGE_LOCAL_PATH=.data/storage');
  push('');

  // Ports
  push('# Ports');
  push('PORT=' + config.ports.api);
  push('ADMIN_PORT=' + config.ports.admin);
  push('WEB_PORT=' + config.ports.web);
  push('');

  // Campos especiais com comentários (ordem lógica)
  const specialFields: Array<{ key: string; value: string; comment?: string[] }> = [
    {
      key: 'PUBLIC_API_URL',
      value: '/api',
      comment: [
        '# Admin <-> API communication (required for browser fetch)',
        '# DEV (recommended): Proxy mode — Admin proxies /api to API, cookies work cross-port.',
        '#   No /etc/hosts needed. PUBLIC_API_URL=/api makes Admin use relative path.',
        '#   ADMIN_API_PROXY_TARGET forwards /api from Admin to API.',
        '# PROD: use your real domain with absolute URLs.',
        '#   PUBLIC_API_URL=https://api.yourdomain.com',
      ],
    },
    {
      key: 'PUBLIC_WEB_URL',
      value: 'http://localhost:' + config.ports.web,
      comment: [
        '# Public site origin used by the Admin for theme previews (iframe + screenshots).',
        '# The Admin is a prebuilt package: this value is injected at runtime, not at build.',
        '# DEV: http://localhost:' + config.ports.web,
        '# PROD: https://yourdomain.com (must be reachable from the browser)',
      ],
    },
    {
      key: 'CORS_ORIGINS',
      value: 'http://localhost:' + config.ports.admin + ',http://127.0.0.1:' + config.ports.admin,
      comment: [
        '# CORS origins for Admin (dev) — change to your real domain in prod',
      ],
    },
    {
      key: 'TRUSTED_ORIGINS',
      value: 'http://localhost:' + config.ports.admin + ',http://127.0.0.1:' + config.ports.admin,
      comment: [
        '# Trusted origins for CSRF (dev) — change to your real domain in prod',
      ],
    },
    {
      key: 'ADMIN_API_PROXY_TARGET',
      value: 'http://localhost:' + config.ports.api,
      comment: [
        '# Admin API proxy (DEV only) — forwards /api requests from admin to API.',
        '# This avoids cross-port cookie issues with SameSite=lax on fetch requests.',
        '# Set automatically by `okcms dev` and `okcms start` in development.',
      ],
    },
    {
      key: 'AUTH_COOKIE_DOMAIN',
      value: 'localhost',
      comment: [
        '# Auth cookies',
        '# DEV (proxy mode): AUTH_COOKIE_DOMAIN=localhost works because Admin proxies /api to API',
        '#   (cookies are same-origin via proxy). No lvh.me needed.',
        '# DEV (lvh.me mode): AUTH_COOKIE_DOMAIN=.lvh.me  AUTH_COOKIE_SAMESITE=lax  AUTH_COOKIE_SECURE=false',
        '# PROD: AUTH_COOKIE_DOMAIN=.yourdomain.com  AUTH_COOKIE_SAMESITE=none  AUTH_COOKIE_SECURE=true',
      ],
    },
    {
      key: 'AUTH_COOKIE_SAMESITE',
      value: 'lax',
      comment: [],
    },
    {
      key: 'AUTH_COOKIE_SECURE',
      value: 'false',
      comment: [],
    },
    {
      key: 'AUTH_COOKIE_ACCESS_MAXAGE',
      value: '900',
      comment: [],
    },
    {
      key: 'AUTH_COOKIE_REFRESH_MAXAGE',
      value: '2592000',
      comment: [],
    },
    {
      key: 'JWT_EXPIRES_IN',
      value: '15m',
      comment: [
        '# JWT (access token) — short lived (15m default)',
      ],
    },
    {
      key: 'REFRESH_TOKEN_EXPIRES_IN',
      value: '7d',
      comment: [
        '# Refresh token — long lived (7d default)',
      ],
    },
    {
      key: 'JWT_KEYS',
      value: '',
      comment: [
        '# RS256 signing keys (JSON). Generated automatically by okcms init / okcms dev',
        '# when empty; production MUST set it explicitly and keep it stable across deploys.',
      ],
    },
    {
      key: 'BCRYPT_ROUNDS',
      value: '12',
      comment: [],
    },
    {
      key: 'AUTH_CSRF_ENABLED',
      value: 'true',
      comment: [
        '# CSRF (double-submit cookie)',
      ],
    },
    {
      key: 'AUTH_CSRF_HEADER',
      value: 'x-csrf-token',
      comment: [],
    },
    {
      key: 'AUTH_CSRF_COOKIE',
      value: 'csrf_token',
      comment: [],
    },
  ];

  const specialKeys = new Set(specialFields.map((f) => f.key));

  const skipKeys = new Set([
    'DB_ENGINE', 'DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD',
    'DATABASE_URL',
    'REDIS_HOST', 'REDIS_PORT', 'REDIS_PASSWORD', 'REDIS_DB',
    'STORAGE_DRIVER', 'STORAGE_LOCAL_PATH',
    'PORT', 'ADMIN_PORT', 'WEB_PORT',
    'PUBLIC_API_URL', 'PUBLIC_WEB_URL',
    'CORS_ORIGINS', 'TRUSTED_ORIGINS',
    'ADMIN_API_PROXY_TARGET',
    'AUTH_COOKIE_DOMAIN', 'AUTH_COOKIE_SAMESITE', 'AUTH_COOKIE_SECURE',
    'AUTH_COOKIE_ACCESS_MAXAGE', 'AUTH_COOKIE_REFRESH_MAXAGE',
    'JWT_EXPIRES_IN', 'REFRESH_TOKEN_EXPIRES_IN', 'JWT_KEYS', 'BCRYPT_ROUNDS',
    'AUTH_CSRF_ENABLED', 'AUTH_CSRF_HEADER', 'AUTH_CSRF_COOKIE',
  ]);

  // Campos especiais com comentários
  for (const sf of specialFields) {
    if (sf.comment && sf.comment.length > 0) {
      for (const c of sf.comment) push(c);
    }
    push(sf.key + '=' + sf.value);
  }
  push('');

  // Campos restantes do schema que não são especiais nem skippados
  const remainingFields = ENV_FIELDS.filter(
    (f) => !skipKeys.has(f.key) && !specialKeys.has(f.key)
  );
  if (remainingFields.length > 0) {
    push('# Additional configuration (from env-schema catalog):');
    for (const field of remainingFields) {
      push(field.key + '=' + (field.default ?? ''));
    }
    push('');
  }

  return out.join('\n') + '\n';
}

/**
 * Acrescenta ao `.gitignore` do projeto só o que ainda não está lá.
 *
 * `okcms init` pode rodar num diretório que o operador já versionou — reescrever
 * o arquivo apagaria as regras dele. Por isso é merge, sempre.
 */
async function mergeGitignore(root: string, entries: string[]): Promise<void> {
  const path = join(root, '.gitignore');
  const current = existsSync(path) ? await readFile(path, 'utf-8') : '';
  const present = new Set(current.split(/\r?\n/).map((line) => line.trim()));
  const missing = entries.filter((entry) => !present.has(entry));
  if (missing.length === 0) return;

  const body = current.length === 0 ? '' : `${current.replace(/\s+$/, '')}\n\n`;
  const header = current.length === 0 ? '# OkCMS\n' : '# okcms init\n';
  await writeFile(`${path}`, `${body}${header}${missing.join('\n')}\n`, 'utf-8');
}

export async function scaffoldProject(
  targetDir: string,
  name: string,
  lang: DocsLang = DEFAULT_DOCS_LANG,
  /** Runs after the files are written and BEFORE the "Next steps" summary. */
  beforeSummary?: () => Promise<void>,
): Promise<string> {
  const root = resolve(process.cwd(), targetDir);
  const provider = 'postgres';
  const dbPort = '5432';
  const dbUser = 'postgres';

  console.log(`${style.cyan('◈')} ${style.bold('OKCMS')} ${style.dim('· project setup')}`);
  console.log(style.dim(`  Creating ${name} at ${root}`));

  await mkdir(join(root, 'themes'), { recursive: true });
  await mkdir(join(root, 'plugins'), { recursive: true });
  await mkdir(join(root, 'migrations'), { recursive: true });

  // Default theme: copied from the REAL theme directory (identical to the
  // monorepo) — `getThemeAssetDir` resolves `dist/themes/default` in the
  // published package and the monorepo copy in development. Only when no
  // directory resolves does it fall back to the generated strings, which are
  // produced from that same directory. Never overwrites on re-init — the
  // operator may have edited the theme.
  const themeAssetDir = getThemeAssetDir();
  if (!themeAssetDir) {
    console.log(
      style.dim('  [scaffold] theme directory not found — using embedded themes/default copy')
    );
  }
  const themeFiles = ensureThemeStyleAssets(
    themeAssetDir ? await readThemeFiles(themeAssetDir) : embeddedThemeFiles(),
  );
  for (const [relative, content] of themeFiles) {
    const target = join(root, 'themes', 'default', relative);
    if (existsSync(target)) continue;
    await mkdir(dirname(target), { recursive: true });
    if (content instanceof Buffer) {
      writeFileSync(target, content);
    } else {
      await writeFile(target, content, 'utf-8');
    }
  }

  // Bundle the supported Mermaid field example so a fresh project has one
  // working custom field available without a separate download step.
  const mermaidPluginAssetDir = getMermaidPluginAssetDir();
  if (!mermaidPluginAssetDir) {
    throw new Error('Bundled mermaid-field plugin assets are missing from the CLI package');
  }
  const mermaidPluginFiles = await readPluginFiles(mermaidPluginAssetDir);
  for (const [relative, content] of mermaidPluginFiles) {
    const target = join(root, 'plugins', 'mermaid-field', relative);
    if (existsSync(target)) continue;
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, content, 'utf-8');
  }

  const config = defaultProjectConfig(name);
  await writeFile(
    join(root, DEFAULT_CONFIG_FILENAME),
    JSON.stringify(config, null, 2),
    'utf-8'
  );

  // package.json do projeto — apps do OkCMS como dependências. Cada range é
  // resolvido INDEPENDENTEMENTE pela versão real publicada do pacote (npm →
  // fallback `APP_VERSIONS` do build) e passado pela janela de dois minors de
  // `appRangeFor`. Ancorar na versão da CLI era o bug de ETARGET: os pacotes
  // são versionados de forma independente e a janela da CLI não encontrava
  // nada. Não sobrescreve manifest existente.
  const appRanges = await resolveAppRanges();
  const manifestPath = join(root, 'package.json');
  if (!existsSync(manifestPath)) {
    const manifest = {
      name: toPackageName(name),
      version: '0.1.0',
      private: true,
      // The default theme is a private workspace so one install also installs
      // its React/Vite build dependencies; users do not need a second install
      // inside themes/default.
      workspaces: ['themes/*'],
      // Atalhos executáveis sem instalação global: npm/bun injetam
      // node_modules/.bin no PATH de scripts — `bun run migrate` /
      // `npm run start` funcionam logo após o init.
      scripts: {
        menu: 'okcms menu',
        dev: 'okcms dev',
        start: 'okcms start',
        stop: 'okcms stop',
        status: 'okcms status',
        doctor: 'okcms doctor',
        migrate: 'okcms db:migrate',
        'db-status': 'okcms db:status',
        'db-inventory': 'okcms db:inventory --json',
        'db-rollback': 'okcms db:rollback',
        backup: 'okcms db:backup',
        restore: 'okcms db:restore',
        seed: 'okcms seed',
        update: 'okcms update',
        'update-plan': 'okcms update --dry-run',
        deploy: 'okcms deploy',
      },
      // Atalhos executáveis via bun run / npm run: node_modules/.bin injeta
      // o okcms local no PATH dos scripts, então `bun run start` e
      // `bun run dev` funcionam sem instalação global e sem bunx.
      dependencies: {
        '@oktis-works/api': appRanges['@oktis-works/api'],
        '@oktis-works/admin': appRanges['@oktis-works/admin'],
        '@oktis-works/web': appRanges['@oktis-works/web'],
        '@oktis-works/worker': appRanges['@oktis-works/worker'],
        '@oktis-works/core': appRanges['@oktis-works/core'],
        '@oktis-works/plugin-runtime': appRanges['@oktis-works/plugin-runtime'],
        // Theme toolchain: `okcms theme:build` and the compiled-theme plugin
        // both run from the project, so the ranges are anchored per package.
        '@oktis-works/theme-builder': appRanges['@oktis-works/theme-builder'],
        '@oktis-works/theme-runtime': appRanges['@oktis-works/theme-runtime'],
        '@oktis-works/theme-sdk': appRanges['@oktis-works/theme-sdk'],
      },
      devDependencies: {
        // CLI wrapper (binário `okcms`/`create-okcms`) — anchored on the
        // wrapper's OWN published version, never on the product version.
        'create-okcms': appRanges[CLI_WRAPPER_PACKAGE],
      },
    };
    await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf-8');
  }

  const envExample = generateEnvExampleFromSchema(provider, config, dbPort, dbUser);

  await writeFile(join(root, '.env.example'), envExample, 'utf-8');

  // Escreve .env imediatamente (se ainda não existir) para o projeto já subir configurado.
  // O .env recebe um par RS256 real — o exemplo fica com a chave vazia para o
  // operador (ou o `okcms dev`) gerar no destino de produção.
  const envPath = join(root, '.env');
  if (!existsSync(envPath)) {
    const envWithKeys = envExample.replace(
      /^JWT_KEYS=$/m,
      () => 'JWT_KEYS=' + generateJwtKeysValue()
    );
    await writeFile(envPath, envWithKeys, 'utf-8');
  }

  const compose = provider === 'postgres' ? `services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: \${DB_NAME:-okcms}
      POSTGRES_USER: \${DB_USER:-postgres}
      POSTGRES_PASSWORD: \${DB_PASSWORD:-postgres}
    ports:
      - "\${DB_PORT:-5432}:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U \${DB_USER:-postgres}"]
      interval: 5s
      timeout: 3s
      retries: 10

  redis:
    image: redis:7-alpine
    ports:
      - "\${REDIS_PORT:-6379}:6379"
    volumes:
      - redisdata:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 3s
      retries: 10

volumes:
  pgdata:
  redisdata:
` : `services:
  db:
    image: postgres:16-alpine
    environment:
      POSTGRES_DB: \${DB_NAME:-okcms}
      POSTGRES_USER: \${DB_USER:-postgres}
      POSTGRES_PASSWORD: \${DB_PASSWORD:-postgres}
    ports:
      "\${DB_PORT:-5432}:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD", "pg_isready", "-U", "\${DB_USER:-postgres}", "-d", "\${DB_NAME:-okcms}"]
      interval: 5s
      timeout: 3s
      retries: 10

  redis:
    image: redis:7-alpine
    ports:
      - "\${REDIS_PORT:-6379}:6379"
    volumes:
      - redisdata:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 5s
      timeout: 3s
      retries: 10

volumes:
  ${provider}-data:
  redisdata:
`;

  await writeFile(join(root, 'docker-compose.yml'), compose, 'utf-8');

  // --- deploy Docker (blue/green) ------------------------------------------
  // Escrito no init, não no primeiro deploy: o projeto nasce com a estrutura
  // completa (imagem única, infra, lanes, template do nginx) e o operador vê
  // tudo no git desde o primeiro commit. `writeDeployAssets` não sobrescreve
  // nada — um re-init de projeto já configurado é no-op aqui.
  const deployCreated = writeDeployAssets(root, 'blue', {
    DB_ENGINE: provider,
    PORT: String(config.ports.api),
    WEB_PORT: String(config.ports.web),
    ADMIN_PORT: String(config.ports.admin),
  }, provider);

  await mergeGitignore(root, ['.env', 'node_modules/', 'dist/', ...DEPLOY_GITIGNORE]);

  // Documentação do projeto — só escreve se não existir (não sobrescreve
  // README editado pelo usuário em re-init). A língua (en/pt) vem do `--lang`
  // ou do menu do init; o nome do arquivo é sempre o mesmo.
  let docsWritten = 0;
  for (const [filename, content] of [
    ['README.md', projectReadme(name, lang)],
    ['PLUGIN.md', pluginDoc(lang)],
    ['THEME.md', themeDoc(lang)],
    ['docs/provider-matrix.md', providerMatrixDoc(lang)],
  ] as const) {
    const docPath = join(root, filename);
    if (!existsSync(docPath)) {
      await mkdir(dirname(docPath), { recursive: true });
      await writeFile(docPath, content, 'utf-8');
      docsWritten += 1;
    }
  }
  const scaffoldValidation = validateScaffold(root, { allowExistingPackage: true });
  if (!scaffoldValidation.ok) {
    throw new Error(`Generated project validation failed: ${scaffoldValidation.errors.join('; ')}`);
  }
  const relTarget = targetDir === '.' ? null : targetDir;
  const cfgName = DEFAULT_CONFIG_FILENAME;

  // What was created, before the (possibly slow) dependency install: the user
  // sees concrete progress while the loader is still spinning below.
  console.log('');
  console.log(`  ${style.green(symbol.ok)} Project "${name}" created at ${root}`);
  if (deployCreated.length > 0) {
    console.log(
      `  ${style.green(symbol.ok)} Docker deploy files ready (${deployCreated.length})`
    );
  }
  if (docsWritten > 0) {
    console.log(`  ${style.green(symbol.ok)} Docs written (${docsLangLabel(lang)})`);
  }

  // Dependency install comes before the summary: printing "Next steps" and
  // then blocking for a minute on `bun install` makes the user type into a
  // shell that is not ready yet.
  if (beforeSummary) await beforeSummary();

  // --- Next steps -----------------------------------------------------------
  // Compact and single-column on purpose: two numbered steps to get moving
  // (cd + README), then the day-to-day commands grouped as DEV and PROD. Every
  // command sits on a fixed column so it never wraps on an 80-col terminal,
  // and the hints carry the alternatives (bun run *, scripts).
  const INDENT = '         '; // aligns with "  DEV    " / "  PROD   "
  const command = (label: string, hint: string): string =>
    `${INDENT}${label.padEnd(26)}${style.dim(hint)}`;

  console.log('');
  console.log(`  ${style.bold('Next steps')}`);
  let step = 1;
  if (relTarget !== null) {
    console.log(`    ${step++}. cd ${relTarget}`);
  }
  console.log(`    ${step++}. Read README.md to get started`);

  console.log('');
  console.log(`  ${style.bold('DEV')}    ${'edit .env'.padEnd(26)}${style.dim('(DB_PASSWORD · JWT_KEYS)')}`);
  console.log(command('bun run dev', `(env · ${provider} · Redis · migrations · apps)`));
  console.log(command('bun run migrate', '(or: okcms db:migrate; manual migration only)'));
  console.log(command('bun run start', '(apps only, after bun run dev --skip-start)'));
  console.log(command('okcms menu', '(interactive command center)'));

  console.log('');
  console.log(`  ${style.bold('PROD')}   ${'okcms deploy'.padEnd(26)}${style.dim('(docker · blue/green, simple or pm2)')}`);

  console.log('');
  console.log(`  ${style.bold('config')}  ${cfgName}`);
  console.log(`  ${style.bold('docs')}    README.md · PLUGIN.md · THEME.md`);
  console.log(`  ${style.bold('help')}    okcms --help`);
  return root;
}

export interface ScaffoldValidation {
  ok: boolean;
  errors: string[];
}

/** Validates the generated contract before dependency installation or handoff. */
export function validateScaffold(
  root: string,
  options: { allowExistingPackage?: boolean } = {}
): ScaffoldValidation {
  const required = [DEFAULT_CONFIG_FILENAME, '.env', '.env.example', 'package.json', 'migrations'];
  const errors = required.filter((entry) => !existsSync(join(root, entry))).map((entry) => `missing ${entry}`);
  try {
    const config = JSON.parse(readFileSync(join(root, DEFAULT_CONFIG_FILENAME), 'utf-8')) as { name?: unknown };
    if (typeof config.name !== 'string' || config.name.length === 0) errors.push('config.name is required');
  } catch {
    errors.push('okcms.config.json is not valid JSON');
  }
  try {
    const packageJson = JSON.parse(readFileSync(join(root, 'package.json'), 'utf-8')) as {
      scripts?: Record<string, unknown>;
      dependencies?: Record<string, unknown>;
      devDependencies?: Record<string, unknown>;
    };
    if (options.allowExistingPackage !== true) {
      for (const script of ['menu', 'dev', 'migrate', 'doctor', 'deploy']) {
        if (typeof packageJson.scripts?.[script] !== 'string') errors.push(`missing package script ${script}`);
      }
      if (typeof packageJson.dependencies?.['@oktis-works/core'] !== 'string') errors.push('missing core dependency');
      for (const name of ['@oktis-works/theme-builder', '@oktis-works/theme-runtime', '@oktis-works/theme-sdk']) {
        if (typeof packageJson.dependencies?.[name] !== 'string') errors.push(`missing ${name} dependency`);
      }
      if (typeof packageJson.devDependencies?.['create-okcms'] !== 'string') errors.push('missing CLI devDependency');
    }
  } catch {
    errors.push('package.json is not valid JSON');
  }
  if (existsSync(join(root, '.env'))) {
    const env = readFileSync(join(root, '.env'), 'utf-8');
    if (!/^DB_ENGINE=postgres$/m.test(env)) errors.push('generated environment must select postgres as database provider');
  }
  return { ok: errors.length === 0, errors };
}
