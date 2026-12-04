#!/usr/bin/env node
/**
 * scripts/sync-version.mjs
 *
 * SINGLE VERSION ANCHOR: `package.json#version` of `packages/cms`.
 *
 * `@oktis-works/cms` is the only publishable that carries CMS_VERSION, so its
 * package version is the CMS/product version. Every other anchor is derived
 * from it here:
 *   1. root `package.json#version` (private `okcms` workspace, never published
 *      — it mirrors the product version so the README, the tag and the release
 *      notes all read from one number);
 *   2. `CMS_VERSION` in `packages/cms/src/sdk/validation/compatibility.ts`
 *      (generated literal, exported for plugins/themes during the 3.0.x line
 *      and removed in 3.1.0 with the validation shim);
 *   3. the root `CMS_VERSION` file (human/deploy reference);
 *   4. `README.md` and `README.pt-BR.md` titles (`# OkCMS vX.Y.Z`).
 *
 * `create-okcms` is NOT derived from this anchor: it is an unscoped wrapper on
 * its own 1.x line and never follows the product version.
 *
 * Usage:
 *   bun run sync-version            # validate, exit 1 on divergence
 *   bun run sync-version --write    # rewrite every derived anchor
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const SEMVER = /^\d+\.\d+\.\d+$/;

const args = process.argv.slice(2);
const write = args.includes('--write');

const errors = [];
const writes = [];

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const withTrailingNewline = (value) => (value.endsWith('\n') ? value : `${value}\n`);

// ---------------------------------------------------------------------------
// single anchor: packages/cms/package.json
// ---------------------------------------------------------------------------
const cmsPkgPath = join(ROOT, 'packages', 'cms', 'package.json');
if (!existsSync(cmsPkgPath)) {
  console.error(`✗ version anchor not found: ${cmsPkgPath}`);
  process.exit(1);
}
const version = String(readJson(cmsPkgPath).version ?? '');
if (!SEMVER.test(version)) {
  console.error(`✗ packages/cms/package.json: version "${version}" is not semver X.Y.Z`);
  process.exit(1);
}

// ---------------------------------------------------------------------------
// 1. root package.json mirrors the anchor
// ---------------------------------------------------------------------------
{
  const rootPath = join(ROOT, 'package.json');
  const rootPkg = readJson(rootPath);
  if (String(rootPkg.version) !== version) {
    const previous = String(rootPkg.version);
    if (write) {
      rootPkg.version = version;
      writes.push({ label: 'package.json (root version)', detail: `${previous} → ${version}` });
      writeFileSync(rootPath, `${JSON.stringify(rootPkg, null, 2)}\n`);
    } else {
      errors.push(`root package.json version: ${previous} (expected ${version})`);
    }
  }
}

// ---------------------------------------------------------------------------
// 2. CMS_VERSION constant === anchor
// ---------------------------------------------------------------------------
{
  const compatPath = join(ROOT, 'packages', 'cms', 'src', 'sdk', 'validation', 'compatibility.ts');
  if (existsSync(compatPath)) {
    const content = readFileSync(compatPath, 'utf8');
    const match = content.match(/CMS_VERSION\s*=\s*'([^']+)'/);
    if (!match) {
      errors.push('CMS_VERSION not found in packages/cms/src/sdk/validation/compatibility.ts');
    } else if (match[1] !== version) {
      if (write) {
        const updated = content.replace(/CMS_VERSION\s*=\s*'[^']+'/, `CMS_VERSION = '${version}'`);
        writes.push({ label: 'CMS_VERSION (cms/sdk/validation/compatibility.ts)', detail: `${match[1]} → ${version}` });
        writeFileSync(compatPath, updated);
      } else {
        errors.push(`CMS_VERSION (cms/sdk/validation/compatibility.ts): ${match[1]} (expected ${version})`);
      }
    }
  } else {
    errors.push('packages/cms/src/sdk/validation/compatibility.ts not found');
  }
}

// ---------------------------------------------------------------------------
// 3. root CMS_VERSION file === anchor
// ---------------------------------------------------------------------------
{
  const cmsVersionPath = join(ROOT, 'CMS_VERSION');
  if (existsSync(cmsVersionPath)) {
    const current = readFileSync(cmsVersionPath, 'utf8').trim();
    if (current !== version) {
      if (write) {
        writes.push({ label: 'CMS_VERSION (root file)', detail: `${current} → ${version}` });
        writeFileSync(cmsVersionPath, `${version}\n`);
      } else {
        errors.push(`CMS_VERSION file (${current}) (expected ${version})`);
      }
    }
  } else if (write) {
    writes.push({ label: 'CMS_VERSION (root file)', detail: `created ${version}` });
    writeFileSync(cmsVersionPath, `${version}\n`);
  } else {
    errors.push('CMS_VERSION file not found at the repository root');
  }
}

// ---------------------------------------------------------------------------
// 4. README titles === anchor
// ---------------------------------------------------------------------------
for (const readme of ['README.md', 'README.pt-BR.md']) {
  const readmePath = join(ROOT, readme);
  if (!existsSync(readmePath)) continue;
  const content = readFileSync(readmePath, 'utf8');
  const match = content.match(/^# OkCMS v([^\n]+)/m);
  if (!match) {
    errors.push(`${readme}: title "# OkCMS v..." not found`);
  } else if (match[1] !== version) {
    if (write) {
      const updated = content.replace(/^# OkCMS v[^\n]+/m, `# OkCMS v${version}`);
      writes.push({ label: `${readme} (title)`, detail: `v${match[1]} → v${version}` });
      writeFileSync(readmePath, withTrailingNewline(updated));
    } else {
      errors.push(`${readme} title: v${match[1]} (expected v${version})`);
    }
  }
}

// ---------------------------------------------------------------------------
// report
// ---------------------------------------------------------------------------
if (errors.length) {
  for (const e of errors) console.error(`✗ ${e}`);
  if (write) {
    console.error(`\n✗ ${errors.length} divergence(s) could not be fixed — review manually.`);
  } else {
    console.error(`\n✗ ${errors.length} divergence(s). Fix with: bun run sync-version --write`);
  }
  process.exit(1);
}

if (write && writes.length) {
  for (const w of writes) console.log(`✎ ${w.label}: ${w.detail}`);
  console.log(`\n✓ ${writes.length} file(s) synced to CMS version ${version}`);
} else {
  console.log(`✓ version anchors in sync — CMS version ${version} (packages/cms)`);
}
