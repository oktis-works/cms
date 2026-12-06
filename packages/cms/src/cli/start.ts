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
  env: Record<string, string>,
  preferredEntry?: string
): void {
  const resolved = resolveAppCommand(context.root, pkg, 'bun', preferredEntry);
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
  clearPids();

  const running = [...children.values()];
  if (running.length === 0) {
    process.exit(code);
  }

  // Wait for the children to flush, but never hang the terminal: the old
  // 100 ms window let an app that ignored SIGTERM outlive `okcms start`, and
  // the wizard then reopened its menu over a still-held port.
  let pending = running.length;
  const finish = (): void => {
    pending -= 1;
    if (pending > 0) return;
    clearTimeout(timer);
    process.exit(code);
  };
  const timer = setTimeout(() => {
    for (const child of running) {
      try {
        child.kill('SIGKILL');
      } catch {
        // already gone
      }
    }
    process.exit(code);
  }, 3_000);

  for (const child of running) {
    child.once('exit', finish);
    try {
      child.kill('SIGTERM');
    } catch {
      finish();
    }
  }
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

  const base = projectEnv(context);
  const isDev = process.env['NODE_ENV'] !== 'production';

  // Single process: API + Admin + Web + Jobs (pg-boss)
  const appEnv: Record<string, string> = {
    ...base,
    PORT: String(context.ports.api),
    ADMIN_PORT: String(context.ports.admin),
    WEB_PORT: String(context.ports.web),
    PUBLIC_API_URL: isDev ? '/api' : process.env['PUBLIC_API_URL']?.trim() || `http://localhost:${context.ports.api}`,
    PUBLIC_WEB_URL: process.env['PUBLIC_WEB_URL']?.trim() || `http://localhost:${context.ports.web}`,
    PUBLIC_ADMIN_URL: process.env['PUBLIC_ADMIN_URL']?.trim() || `http://localhost:${context.ports.admin}`,
  };
  if (isDev) appEnv['ADMIN_API_PROXY_TARGET'] = `http://localhost:${context.ports.api}`;

  // `@oktis-works/cms` declares the CLI as `main`; the API/server lives in
  // `dist/server/main.js`. Prefer it explicitly, otherwise `start` would spawn
  // the CLI and exit with the help text.
  spawnApp('app', '@oktis-works/cms', context, appEnv, 'dist/server/main.js');

  process.on('SIGINT', () => {
    stopThemeWatchers?.();
    shutdown(130);
  });
  process.on('SIGTERM', () => {
    stopThemeWatchers?.();
    shutdown(143);
  });

  await new Promise(() => {
    // mantém o processo vivo enquanto os filhos estiverem rodando
  });
}
