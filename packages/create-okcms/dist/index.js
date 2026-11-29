#!/usr/bin/env node
// @oktis-works/cms - CLI entry point
// Supports both: create-okcms <project-name> and okcms <command> [...args]
import { execSync } from 'node:child_process';
// Known commands that should NOT be treated as project names
const KNOWN_COMMANDS = new Set([
    'dev', 'start', 'stop', 'status', 'doctor', 'migrate', 'rollback',
    'db:migrate', 'db:rollback', 'db:status', 'db:inventory', 'db:backup',
    'db:restore', 'seed', 'user:create', 'config', 'plugin:install',
    'plugin:manage', 'plugin:list', 'theme:build', 'help', '--help', '-h'
]);
const args = process.argv.slice(2);
if (args.length === 0) {
    console.log('Usage:');
    console.log('  create-okcms <project-name>   Create a new OkCMS project');
    console.log('  okcms <command> [args]        Run any OkCMS CLI command');
    process.exit(0);
}
const [firstArg, ...restArgs] = args;
if (!firstArg) {
    console.log('Usage:');
    console.log('  create-okcms <project-name>   Create a new OkCMS project');
    console.log('  okcms <command> [args]        Run any OkCMS CLI command');
    process.exit(0);
}
// If the first argument looks like a project name (not a known command),
// treat it as `create-okcms init <project-name>`
if (!KNOWN_COMMANDS.has(firstArg)) {
    try {
        execSync(`okcms init ${firstArg} ${restArgs.join(' ')}`, {
            stdio: 'inherit',
        });
    }
    catch (error) {
        process.exit(1);
    }
}
else {
    // Pass through to the original CLI commands
    try {
        execSync(`okcms ${[firstArg, ...restArgs].join(' ')}`, {
            stdio: 'inherit',
        });
    }
    catch (error) {
        process.exit(1);
    }
}
