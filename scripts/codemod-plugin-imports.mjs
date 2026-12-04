#!/usr/bin/env node
/**
 * scripts/codemod-plugin-imports.mjs
 *
 * Rewrites v2.x package imports to the v3 subpath exports. Dry-run by default.
 *
 *   node scripts/codemod-plugin-imports.mjs <dir> [--write]
 *
 * It handles `.ts`, `.tsx`, `.js`, `.mjs`, `.cjs` and plugin/theme manifests
 * (`package.json`, `plugin.json`, `theme.json`): import specifiers and JSON
 * dependency keys both go through the same mapping.
 */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const MAPPING = {
  '@oktis-works/types': '@oktis-works/cms/sdk/types',
  '@oktis-works/validation': '@oktis-works/cms/sdk/validation',
  '@oktis-works/plugin-sdk': '@oktis-works/cms/sdk/plugin',
  '@oktis-works/theme-sdk': '@oktis-works/cms/sdk/theme',
  '@oktis-works/api-client': '@oktis-works/cms/sdk/api-client',
  '@oktis-works/ui': '@oktis-works/cms/admin/ui',
};

const EXTENSIONS = ['.ts', '.tsx', '.js', '.mjs', '.cjs', '.json'];
const SKIP_DIRS = new Set(['node_modules', 'dist', '.git', '.versions']);

const args = process.argv.slice(2);
const target = args.find((arg) => !arg.startsWith('--'));
const write = args.includes('--write');

if (!target) {
  console.error('usage: node scripts/codemod-plugin-imports.mjs <dir> [--write]');
  process.exit(2);
}

/** `@oktis-works/validation/basic` → `@oktis-works/cms/sdk/validation/basic`. */
function rewrite(content) {
  let changed = false;
  let next = content;
  for (const [from, to] of Object.entries(MAPPING)) {
    const pattern = new RegExp(`${from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(/[^'"\\s]*)`, 'g');
    next = next.replace(pattern, (_match, subpath = '') => {
      changed = true;
      return `${to}${subpath}`;
    });
  }
  return changed ? next : null;
}

const files = [];
function walk(dir) {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const path = join(dir, entry);
    const stat = statSync(path);
    if (stat.isDirectory()) walk(path);
    else if (EXTENSIONS.some((ext) => entry.endsWith(ext))) files.push(path);
  }
}

walk(target);

let touched = 0;
for (const file of files) {
  const content = readFileSync(file, 'utf8');
  const next = rewrite(content);
  if (!next) continue;
  touched += 1;
  console.log(`${write ? '✎' : '·'} ${file}`);
  if (write) writeFileSync(file, next);
}

const verb = write ? 'rewritten' : 'would be rewritten';
console.log(`\n${touched} file(s) ${verb}.${write ? '' : ' Re-run with --write to apply.'}`);
