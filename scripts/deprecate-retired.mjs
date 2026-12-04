#!/usr/bin/env node
/**
 * scripts/deprecate-retired.mjs
 *
 * Sets npm deprecation messages for the artifacts retired in 3.0.0 and for the
 * version-numbering correction of `@oktis-works/cms@4.0.0`. Deprecation is
 * metadata only: no version is unpublished and no tarball is rewritten.
 *
 *   node scripts/deprecate-retired.mjs                 # dry run (default)
 *   node scripts/deprecate-retired.mjs --apply         # retired 16 + cms 4.0.0
 *   node scripts/deprecate-retired.mjs --apply --only validation
 *   node scripts/deprecate-retired.mjs --apply --only cms-400
 *
 * Requires registry credentials: set NPM_TOKEN (or run `npm login`). The publish
 * workflow uses OIDC trusted publishing, which cannot deprecate packages, so
 * this is a separate authorized step.
 */
import { execFileSync } from 'node:child_process';

const RETIRED_MESSAGE =
  'OkCMS 3.0 merged this package into @oktis-works/cms. See docs/migration/v3.md. No further releases.';

const RETIRED = [
  '@oktis-works/admin',
  '@oktis-works/api',
  '@oktis-works/web',
  '@oktis-works/worker',
  '@oktis-works/core',
  '@oktis-works/database',
  '@oktis-works/auth',
  '@oktis-works/config',
  '@oktis-works/types',
  '@oktis-works/plugin-sdk',
  '@oktis-works/plugin-runtime',
  '@oktis-works/theme-sdk',
  '@oktis-works/theme-runtime',
  '@oktis-works/theme-builder',
  '@oktis-works/ui',
  '@oktis-works/api-client',
];

const VALIDATION_MESSAGE =
  'OkCMS 3.0 merged validation into @oktis-works/cms/sdk/validation. This shim is deprecated; it is supported through 3.1.0. See docs/migration/v3.md.';

const CMS_400_MESSAGE =
  'Version 4.0.0 was published during the 3.0.0 release and superseded by 3.0.1, which restored a single version line. Install ^3.0.1 instead.';

const args = process.argv.slice(2);
const apply = args.includes('--apply');
const onlyIndex = args.indexOf('--only');
const only = onlyIndex >= 0 ? args[onlyIndex + 1] : '';

const plan = [];
if (!only || only === 'retired') {
  for (const name of RETIRED) plan.push({ name, range: '', message: RETIRED_MESSAGE });
}
if (!only || only === 'validation') {
  plan.push({ name: '@oktis-works/validation', range: '', message: VALIDATION_MESSAGE });
}
if (!only || only === 'cms-400') {
  plan.push({ name: '@oktis-works/cms', range: '@4.0.0', message: CMS_400_MESSAGE });
}
if (plan.length === 0) {
  console.error(`unknown --only value: "${only}" (expected retired | validation | cms-400)`);
  process.exit(2);
}

function whoami() {
  try {
    return execFileSync('npm', ['whoami'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  } catch {
    return '';
  }
}

if (!apply) {
  for (const item of plan) console.log(`· would deprecate ${item.name}${item.range}: ${item.message}`);
  console.log(`\n${plan.length} package(s) planned. Re-run with --apply to write the deprecation.`);
  process.exit(0);
}

const user = whoami();
if (!user) {
  console.error('✗ not authenticated against the npm registry.');
  console.error('  Set NPM_TOKEN (or run `npm login`) and retry; the OIDC publish workflow cannot deprecate.');
  process.exit(1);
}
console.log(`✓ authenticated as ${user}`);

let failures = 0;
for (const item of plan) {
  const spec = `${item.name}${item.range}`;
  try {
    execFileSync('npm', ['deprecate', spec, item.message], { stdio: 'inherit' });
    console.log(`✓ deprecated ${spec}`);
  } catch {
    failures += 1;
    console.error(`✗ failed to deprecate ${spec}`);
  }
}

if (failures > 0) {
  console.error(`\n✗ ${failures} deprecation(s) failed.`);
  process.exit(1);
}
console.log(`\n✓ ${plan.length} deprecation(s) applied (idempotent — safe to re-run).`);
