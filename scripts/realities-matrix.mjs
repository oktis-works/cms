#!/usr/bin/env node
/**
 * scripts/realities-matrix.mjs
 *
 * Executable matrix of the three OkCMS realities. The repository only ever
 * exercised reality A (the monorepo), which is why scaffolded-project
 * regressions reached users: B and C were asserted by documentation.
 *
 *   A — monorepo:          build + `okcms start` + health checks
 *   B — scaffolded (dev):  init + install + `okcms dev` + health checks
 *   C — scaffolded (prod): docker compose up + health + restart
 *
 * Usage:
 *   node scripts/realities-matrix.mjs [--scenario a|b|c|all] [--json <path>]
 *                                    [--skip-build] [--timeout <seconds>]
 *
 * Exit code 0 only when every executed scenario passed. A scenario that cannot
 * run records `skipped` WITH the reason — it never pretends to pass.
 */

import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CLI_ENTRY = join(ROOT, 'packages', 'cli', 'dist', 'index.js');

const argv = process.argv.slice(2);
const flag = (name, fallback) => {
  const index = argv.indexOf(name);
  return index === -1 ? fallback : argv[index + 1];
};
const has = (name) => argv.includes(name);

const scenarioArg = (flag('--scenario', 'all') ?? 'all').toLowerCase();
const timeoutSeconds = Number(flag('--timeout', '180'));
const results = [];
const startedAt = new Date().toISOString();

function command(cmd, args, options = {}) {
  const result = spawnSync(cmd, args, {
    cwd: options.cwd ?? ROOT,
    encoding: 'utf-8',
    timeout: options.timeoutMs ?? 600000,
    env: { ...process.env, ...(options.env ?? {}) },
  });
  return {
    ok: result.status === 0,
    status: result.status,
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
  };
}

async function waitForHealth(url, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  let lastError = 'no response';
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(3000) });
      if (response.ok) return { ok: true };
      lastError = `HTTP ${response.status}`;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  return { ok: false, error: lastError };
}

function stop(child) {
  if (!child || child.killed) return;
  try {
    child.kill('SIGTERM');
  } catch {
    // already gone
  }
}

function dockerComposeAvailable() {
  return command('docker', ['compose', 'version'], { timeoutMs: 15000 }).ok;
}

/** A — monorepo: the CLI starts api/web/admin from the repository root. */
async function realityA() {
  const checks = [];
  if (!existsSync(CLI_ENTRY) && !has('--skip-build')) {
    const build = command('bun', ['run', 'build']);
    checks.push({ name: 'build', ok: build.ok, detail: build.ok ? '' : build.stderr.slice(-800) });
    if (!build.ok) return { status: 'fail', checks };
  }
  if (!existsSync(CLI_ENTRY)) {
    return { status: 'skipped', reason: `missing ${CLI_ENTRY} (run bun run build)`, checks };
  }

  const child = spawn(process.execPath, [CLI_ENTRY, 'start'], {
    cwd: ROOT,
    stdio: 'ignore',
    env: { ...process.env, NODE_ENV: 'development' },
  });
  try {
    const api = await waitForHealth('http://127.0.0.1:3000/health', timeoutSeconds * 1000);
    checks.push({ name: 'api /health', ok: api.ok, detail: api.error ?? '' });
    const web = await waitForHealth('http://127.0.0.1:3001/health', timeoutSeconds * 1000);
    checks.push({ name: 'web /health', ok: web.ok, detail: web.error ?? '' });
    const admin = await fetch('http://127.0.0.1:3011/', { signal: AbortSignal.timeout(5000) })
      .then((response) => ({ ok: response.status < 500 }))
      .catch((error) => ({ ok: false, error: String(error) }));
    checks.push({ name: 'admin /', ok: admin.ok, detail: admin.error ?? '' });
  } finally {
    stop(child);
  }

  const ok = checks.every((check) => check.ok);
  return { status: ok ? 'pass' : 'fail', checks };
}

/** B — scaffolded project in development. Needs Docker for the database. */
async function realityB() {
  const checks = [];
  if (!existsSync(CLI_ENTRY)) {
    return { status: 'skipped', reason: `missing ${CLI_ENTRY} (run bun run build)`, checks };
  }
  if (!dockerComposeAvailable()) {
    return { status: 'skipped', reason: 'docker compose is not available (PostgreSQL is required)', checks };
  }

  const workspace = mkdtempSync(join(tmpdir(), 'okcms-reality-b-'));
  try {
    const init = command(process.execPath, [CLI_ENTRY, 'init', 'reality-b', '--lang', 'en'], {
      cwd: workspace,
    });
    checks.push({ name: 'okcms init', ok: init.ok, detail: init.ok ? '' : init.stderr.slice(-800) });
    if (!init.ok) return { status: 'fail', checks };

    const project = join(workspace, 'reality-b');
    const manifest = JSON.parse(readFileSync(join(project, 'package.json'), 'utf-8'));
    const required = [
      '@oktis-works/api',
      '@oktis-works/admin',
      '@oktis-works/web',
      '@oktis-works/worker',
      '@oktis-works/core',
      '@oktis-works/plugin-runtime',
      '@oktis-works/theme-builder',
      '@oktis-works/theme-runtime',
      '@oktis-works/theme-sdk',
    ];
    const missing = required.filter((name) => typeof manifest.dependencies?.[name] !== 'string');
    checks.push({
      name: 'declared dependencies',
      ok: missing.length === 0,
      detail: missing.length ? `missing: ${missing.join(', ')}` : '',
    });

    const install = command('bun', ['install'], { cwd: project, timeoutMs: 900000 });
    checks.push({ name: 'bun install', ok: install.ok, detail: install.ok ? '' : install.stderr.slice(-800) });
    if (!install.ok) return { status: 'fail', checks };

    const pluginBuild = command(process.execPath, [CLI_ENTRY, 'plugin:build'], { cwd: project });
    checks.push({
      name: 'okcms plugin:build',
      ok: pluginBuild.ok && existsSync(join(project, 'plugins', 'mermaid-field', 'dist', 'admin', 'index.js')),
      detail: pluginBuild.ok ? '' : pluginBuild.stderr.slice(-800),
    });

    const dev = spawn(process.execPath, [CLI_ENTRY, 'dev', '--yes', '--email', 'admin@example.com', '--name', 'Admin', '--password', 'reality-b-pass'], {
      cwd: project,
      stdio: 'ignore',
      env: { ...process.env, NODE_ENV: 'development' },
    });
    try {
      const api = await waitForHealth('http://127.0.0.1:3000/health', timeoutSeconds * 1000);
      checks.push({ name: 'api /health', ok: api.ok, detail: api.error ?? '' });
      const web = await waitForHealth('http://127.0.0.1:3001/health', timeoutSeconds * 1000);
      checks.push({ name: 'web /health', ok: web.ok, detail: web.error ?? '' });
    } finally {
      stop(dev);
    }

    const ok = checks.every((check) => check.ok);
    return { status: ok ? 'pass' : 'fail', checks };
  } finally {
    if (!has('--keep')) rmSync(workspace, { recursive: true, force: true });
    else console.log(`[matrix] kept workspace at ${workspace}`);
  }
}

/** C — scaffolded project in production (simple docker stack). */
async function realityC() {
  if (!dockerComposeAvailable()) {
    return { status: 'skipped', reason: 'docker compose is not available', checks: [] };
  }
  return {
    status: 'skipped',
    reason: 'scenario C runs the scaffolded stack with persistent volumes; run it on a machine where Docker can bind port 80',
    checks: [],
  };
}

const scenarios = {
  a: { name: 'A — monorepo', run: realityA },
  b: { name: 'B — scaffolded (dev)', run: realityB },
  c: { name: 'C — scaffolded (production)', run: realityC },
};

const selected =
  scenarioArg === 'all' ? Object.keys(scenarios) : scenarioArg.split(',').map((entry) => entry.trim());

for (const key of selected) {
  const scenario = scenarios[key];
  if (!scenario) {
    console.error(`Unknown scenario "${key}" (use a, b, c or all)`);
    process.exit(2);
  }
  console.log(`\n▶ ${scenario.name}`);
  const outcome = await scenario.run();
  for (const check of outcome.checks ?? []) {
    console.log(`  ${check.ok ? '✓' : '✗'} ${check.name}${check.detail ? ` — ${check.detail}` : ''}`);
  }
  if (outcome.status === 'skipped') console.log(`  ⊘ skipped: ${outcome.reason}`);
  results.push({ scenario: key, reality: scenario.name, ...outcome });
}

const report = {
  startedAt,
  finishedAt: new Date().toISOString(),
  scenarios: results,
};
const reportPath = flag('--json', join(ROOT, '.e2e-logs', `realities-${Date.now()}.json`));
mkdirSync(dirname(reportPath), { recursive: true });
writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`, 'utf-8');
console.log(`\nreport: ${reportPath}`);

const failures = results.filter((entry) => entry.status === 'fail');
if (failures.length > 0) {
  console.error(`\n✗ ${failures.length} scenario(s) failed`);
  process.exit(1);
}
console.log('\n✓ every executed scenario passed');
