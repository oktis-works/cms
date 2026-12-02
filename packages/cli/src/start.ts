// @oktis-works/cms - Project Start (API + Admin + Web + Worker)
//
// One resolved project context is passed to every child: `cwd` is the project
// root and the environment carries `OKCMS_PROJECT_DIR`, the extension
// directories and the media root. Children never have to guess from their own
// working directory.
//
// Apps are launched from the project's own `node_modules` (see app-command.ts).
// `bunx` remains only as a loud fallback for a project that was never installed.

import { spawn, type ChildProcess } from 'node:child_process';
import { join } from 'node:path';

import { loadEnvFile } from './env-file.js';
import { loadProjectContext, projectEnv, resolveProjectRoot, type ProjectContext } from './project-context.js';
import { clearPids, recordPid } from './runtime-state.js';
import { startProjectThemeWatchers } from './theme-dev.js';
import { resolveAppCommand } from './app-command.js';

const children = new Map<string, ChildProcess>();
let shuttingDown = false;

/**
 * Carrega o .env do projeto sem sobrescrever variáveis já exportadas pelo
 * shell. Isso é importante tanto para `okcms start` quanto para o processo
 * filho da API: configurações como CORS_ORIGINS e TRUSTED_ORIGINS precisam
 * chegar aos três processos, mas segredos fornecidos pelo ambiente têm
 * precedência.
 */
function loadProjectEnv(root: string): void {
  const values = loadEnvFile(join(root, '.env')).toRecord();
  for (const [key, value] of Object.entries(values)) {
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

/**
 * Starts one application and watches it.
 *
 * A child that exits on its own is a failure: the previous implementation only
 * listened for `error`, so a crashed API left `okcms start` hanging forever
 * with no signal about which app died.
 */
function spawnApp(
  label: string,
  pkg: string,
  context: ProjectContext,
  env: Record<string, string>
): void {
  const resolved = resolveAppCommand(context.root, pkg);
  if (!resolved.local) {
    console.warn(
      `[start] ${label}: ${resolved.reason ?? 'not installed'} — falling back to bunx, ` +
        `which may run a version different from the project lockfile. Run the install step.`
    );
  }
  console.log(`[start] ${label}: ${resolved.label}`);

  const child = spawn(resolved.command, resolved.args, {
    stdio: 'inherit',
    cwd: context.root,
    env: { ...process.env, ...env },
  });

  recordPid(label, child.pid ?? -1);
  children.set(label, child);

  child.on('error', (error) => {
    console.error(`[start] ${label} failed to start:`, error.message);
  });

  child.on('exit', (code, signal) => {
    children.delete(label);
    if (shuttingDown) return;
    console.error(
      `[start] ${label} exited unexpectedly (code=${code ?? 'null'}, signal=${signal ?? 'none'}) — stopping the other apps`
    );
    shutdown(1);
  });
}

function shutdown(code = 0): void {
  if (shuttingDown) return;
  shuttingDown = true;
  for (const child of children.values()) {
    child.kill('SIGTERM');
  }
  clearPids();
  // Give the children a moment to flush, then leave.
  setTimeout(() => process.exit(code), 100);
}

export interface StartOptions {
  /** Project root. Default: `OKCMS_PROJECT_DIR` or `process.cwd()`. */
  cwd?: string;
  /**
   * Start the theme watchers. `okcms dev` sets this to `false` because it owns
   * the watchers (starting them twice built the same theme concurrently).
   */
  themeWatchers?: boolean;
}

export async function startProject(
  options: Record<string, string> = {},
  opts: StartOptions = {}
): Promise<void> {
  const root = resolveProjectRoot({ cwd: opts.cwd });
  loadProjectEnv(root);
  const context = loadProjectContext({ cwd: root });

  // Inicia watchers de tema React/Solid (rebuild automático em dev).
  // Só roda em modo desenvolvimento; produção não assiste fontes.
  let stopThemeWatchers: (() => void) | undefined;
  if (opts.themeWatchers !== false && process.env['NODE_ENV'] !== 'production') {
    try {
      const cleanup = await startProjectThemeWatchers({
        cwd: context.root,
        log: (msg) => console.log(`[theme:dev] ${msg}`),
      });
      if (typeof cleanup === 'function') stopThemeWatchers = cleanup;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.warn(`[start] theme watchers disabled: ${message}`);
    }
  }

  const anyFlag =
    options['api'] !== undefined ||
    options['admin'] !== undefined ||
    options['web'] !== undefined ||
    options['worker'] !== undefined;
  const defaultAll = !anyFlag && options['all'] === undefined;

  const onlyApi = options['api'] !== undefined && !defaultAll;
  const includeAdmin = defaultAll || options['admin'] !== undefined || options['all'] !== undefined;
  const includeWeb = defaultAll || options['web'] !== undefined || options['all'] !== undefined;
  const includeWorker = defaultAll || options['worker'] !== undefined || options['all'] !== undefined;

  const base = projectEnv(context);
  const apiUrl = `http://localhost:${context.ports.api}`;
  const webUrl = process.env['PUBLIC_WEB_URL']?.trim() || `http://localhost:${context.ports.web}`;
  const adminUrl =
    process.env['PUBLIC_ADMIN_URL']?.trim() || `http://localhost:${context.ports.admin}`;
  const isDev = process.env['NODE_ENV'] !== 'production';

  // Force proxy mode in dev: PUBLIC_API_URL=/api + ADMIN_API_PROXY_TARGET
  // This makes cookies work cross-port (admin:3011 → api:3000) without lvh.me.
  // The Admin middleware (apps/admin/src/middleware.ts) activates proxy when
  // ADMIN_API_PROXY_TARGET is set. The Vite dev proxy (astro.config.mjs) also
  // uses this var. In production, the operator should set absolute URLs.
  const publicApiUrl = isDev
    ? '/api'
    : process.env['PUBLIC_API_URL']?.trim() || apiUrl;

  const apiEnv: Record<string, string> = { ...base, PORT: String(context.ports.api) };

  const adminEnv: Record<string, string> = {
    ...base,
    PORT: String(context.ports.admin),
    PUBLIC_API_URL: publicApiUrl,
    PUBLIC_WEB_URL: webUrl,
    PUBLIC_ADMIN_URL: adminUrl,
  };
  if (isDev) adminEnv['ADMIN_API_PROXY_TARGET'] = apiUrl;

  const webEnv: Record<string, string> = {
    ...base,
    WEB_PORT: String(context.ports.web),
    API_URL: apiUrl,
    PUBLIC_API_URL: publicApiUrl,
    PUBLIC_WEB_URL: webUrl,
    PUBLIC_ADMIN_URL: adminUrl,
  };

  const workerEnv: Record<string, string> = { ...base };

  if (onlyApi) {
    spawnApp('api', '@oktis-works/api', context, apiEnv);
  } else {
    spawnApp('api', '@oktis-works/api', context, apiEnv);
    if (includeAdmin) spawnApp('admin', '@oktis-works/admin', context, adminEnv);
    if (includeWeb) spawnApp('web', '@oktis-works/web', context, webEnv);
    // Filas/jobs (bullmq) — REDIS_* vem do .env do projeto. Sem Redis, o
    // worker só loga erros de conexão; os demais apps seguem rodando.
    if (includeWorker) spawnApp('worker', '@oktis-works/worker', context, workerEnv);
  }

  process.on('SIGINT', () => {
    stopThemeWatchers?.();
    shutdown(0);
  });
  process.on('SIGTERM', () => {
    stopThemeWatchers?.();
    shutdown(0);
  });

  await new Promise(() => {
    // mantém o processo vivo enquanto os filhos estiverem rodando
  });
}
