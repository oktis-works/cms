#!/usr/bin/env node
// @oktis-works/cms - CLI entry point
// Supports both: create-okcms <project-name> and okcms <command> [...args]

import { createProject } from '@oktis-works/cms';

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

// If the first argument looks like a project name (not a known command),
// treat it as `create-okcms init <project-name>`
if (!KNOWN_COMMANDS.has(firstArg)) {
  createProject(firstArg, restArgs);
} else {
  // Pass through to the original CLI commands
  const { runDev, runStart, runStop, runStatus, runMigrate, runInit, runThemeBuild } = require('@oktis-works/cms');

  switch (firstArg) {
    case 'dev':
      runDev(restArgs);
      break;
    case 'start':
      runStart(restArgs);
      break;
    case 'stop':
      runStop(restArgs);
      break;
    case 'status':
      runStatus(restArgs);
      break;
    case 'migrate':
    case 'db:migrate':
      runMigrate(restArgs);
      break;
    case 'rollback':
    case 'db:rollback':
      runMigrate(restArgs);
      break;
    case 'doctor':
      runDev(restArgs);
      break;
    case 'init':
      runInit(restArgs);
      break;
    case 'theme:build':
      runThemeBuild(restArgs);
      break;
    default:
      console.error(`Unknown command: ${firstArg}`);
      console.log('Usage:');
      console.log('  create-okcms <project-name>   Create a new OkCMS project');
      console.log('  okcms <command> [args]        Run any OkCMS CLI command');
      process.exit(1);
  }
}