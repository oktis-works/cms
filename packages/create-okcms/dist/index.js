#!/usr/bin/env node
// @oktis-works/cms - create-okcms wrapper entry point.
//
// This wrapper is intentionally unscoped: it is published as `create-okcms`
// so that `bunx create-okcms <project>` / `bun create okcms <project>` work.
//
// Behavior:
//   * `create-okcms <project-name>`  -> runs `init <project-name>` on the real
//     CLI (@oktis-works/cms). No `init` keyword required from the user.
//   * `create-okcms <command> ...`   -> passthrough to the real CLI.
//   * `okcms <command> ...`          -> passthrough to the real CLI (the
//     `init` subcommand lives ONLY in @oktis-works/cms, never here).
//
// The real CLI is always executed by its resolved absolute path — never by
// shelling out to a PATH lookup — so this wrapper can never recurse into
// itself.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
// Commands of @oktis-works/cms. Anything not listed here (and not starting
// with `-` or containing `:`) is treated as a project name by
// `create-okcms <name>`. `init` is deliberately included: the real CLI owns it.
const KNOWN_COMMANDS = new Set([
    'init', 'menu', 'start', 'stop', 'status', 'dev', 'doctor', 'config',
    'seed', 'update', 'redeploy', 'rollback', 'deploy', 'demo', 'help',
    'user:create', 'system:status', 'i18n:extract', 'media:migrate',
    'db:migrate', 'db:rollback', 'db:status', 'db:inventory', 'db:backup',
    'db:restore', 'plugin:create', 'plugin:install', 'plugin:list',
    'plugin:manage', 'plugin:search', 'plugin:build', 'theme:build', 'theme:create',
    'theme:dev', 'theme:list', 'theme:manage', 'theme:search',
]);
/** Absolute path of the real CLI entry point (@oktis-works/cms). */
function resolveCliEntry() {
    try {
        const resolved = import.meta.resolve('@oktis-works/cms');
        if (resolved.startsWith('file:'))
            return fileURLToPath(resolved);
    }
    catch {
        // Fall through to the node_modules walk below.
    }
    // Fallback: walk up from this file looking for the installed dependency.
    let dir = dirname(fileURLToPath(import.meta.url));
    for (;;) {
        const candidate = join(dir, 'node_modules', '@oktis-works', 'cms', 'dist', 'index.js');
        if (existsSync(candidate))
            return candidate;
        const parent = dirname(dir);
        if (parent === dir)
            break;
        dir = parent;
    }
    console.error("✗ Cannot find @oktis-works/cms. Install it with: npm install @oktis-works/cms");
    process.exit(1);
}
/** The real CLI declares `#!/usr/bin/env bun` — use bun when available. */
function pickRuntime() {
    const probe = spawnSync('bun', ['--version'], { stdio: 'ignore' });
    return probe.status === 0 ? 'bun' : process.execPath;
}
function printUsage() {
    console.log('Usage:');
    console.log('  create-okcms <project-name>   Create a new OkCMS project');
    console.log('  okcms <command> [args]        Run any OkCMS CLI command');
}
const invokedAs = basename(process.argv[1] ?? 'create-okcms');
const args = process.argv.slice(2);
let cliArgs;
if (invokedAs.startsWith('okcms')) {
    // `okcms ...` never rewrites arguments: the real CLI resolves every
    // subcommand, including `init`.
    cliArgs = args;
}
else {
    if (args.length === 0) {
        printUsage();
        process.exit(0);
    }
    const first = args[0];
    const rest = args.slice(1);
    const isCommand = first.startsWith('-') || first.includes(':') || KNOWN_COMMANDS.has(first);
    // A bare project name maps to `init <project-name>` — the user never types
    // `init` when using `bunx create-okcms <project>`.
    const mapped = isCommand ? args : ['init', first, ...rest];
    cliArgs = mapped.filter((a) => typeof a === 'string');
}
const cliEntry = resolveCliEntry();
const runtime = pickRuntime();
const result = spawnSync(runtime, [cliEntry, ...cliArgs], { stdio: 'inherit' });
if (result.error) {
    console.error(`✗ Failed to run @oktis-works/cms: ${result.error.message}`);
    process.exit(1);
}
process.exit(result.status ?? 1);
