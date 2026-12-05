#!/usr/bin/env node
// Parity harness (V3.0.0-IMPLEMENTATION-PLAN.md §13.7 / §16).
//
// The admin SPA, its API client and the translation catalogs are moved by hand,
// so the release gate verifies them mechanically instead of by review:
//   - every expected admin route is still registered with the same URL;
//   - every API client method maps to a feature or an explicit removal;
//   - all 14 locales keep their key parity against the `en` baseline;
//   - no static import cycle exists under packages/cms/src;
//   - the active theme still declares a compatible engine/version.
//
// Each check is an independent script so it can also be run on its own; this
// entry point only sequences them and reports a single exit status.

import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const checks = [
  ['admin route inventory', 'scripts/check-admin-routes.mjs'],
  ['api client coverage', 'scripts/check-api-client-coverage.mjs'],
  ['locale parity (14 locales)', 'scripts/check-i18n-parity.mjs'],
  ['import cycles', 'scripts/check-import-cycles.mjs'],
  ['theme compatibility', 'scripts/check-theme-compatibility.mjs'],
];

const failures = [];

for (const [label, script] of checks) {
  process.stdout.write(`\n=== ${label} (${script}) ===\n`);
  const result = spawnSync(process.execPath, [path.join(root, script)], {
    cwd: root,
    stdio: 'inherit',
  });

  if (result.error) {
    failures.push(`${label}: ${result.error.message}`);
    continue;
  }

  if (result.status !== 0) {
    failures.push(`${label}: exited with ${result.status ?? result.signal}`);
  }
}

if (failures.length > 0) {
  console.error(`\n✗ parity harness failed (${failures.length}/${checks.length}):`);
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

console.log(`\n✓ parity harness passed — ${checks.length}/${checks.length} checks`);
