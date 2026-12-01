#!/usr/bin/env node
// scripts/check-changelog-and-changeset.mjs
//
// Enforces that every package change is accompanied by BOTH items,
// working together — never one or the other:
//
//   1. A changeset in .changeset/*.md declaring which package changes,
//      the bump type (patch/minor/major), and a description in English.
//   2. An entry in the package's own CHANGELOG.md documenting what
//      changed, in which version, and why.
//
// Why both are mandatory and complementary:
//
//   The changeset is the source of truth for release automation:
//   changeset version consumes the .md files, calculates new version
//   numbers (lockstep with internal dependencies via the "fixed" group),
//   writes the CHANGELOGs, and prepares manifests for publish.
//   Without a changeset, the package is not bumped nor published.
//
//   The CHANGELOG.md is documentation for the consumer: it is what
//   someone installing the package reads to understand what changed
//   between versions. It is maintained by hand and reviewed in PR.
//   changeset version only inserts the "Updated dependencies" block;
//   the descriptive text must be reviewed and confirmed in the CHANGELOG.
//
//   One without the other is incomplete: changeset without CHANGELOG
//   leaves the consumer without knowing what changed; CHANGELOG without
//   changeset makes the package not be bumped or published, leaving the
//   CHANGELOG orphaned from a version.
//
// Usage:
//   node scripts/check-changelog-and-changeset.mjs
//   # exit 0 if everything is OK, exit 1 with details if something is missing

import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = join(import.meta.dirname, '..');
const CHANGESET_DIR = join(ROOT, '.changeset');
const PACKAGES_DIR = join(ROOT, 'packages');
const APPS_DIR = join(ROOT, 'apps');

const errors = [];

function currentVersion(pkgJsonPath) {
  try {
    return JSON.parse(readFileSync(pkgJsonPath, 'utf8')).version;
  } catch {
    return '0.0.0';
  }
}

/**
 * Resolve the base ref to diff against. In CI, checkout fetches only the merge
 * ref (fetch-depth: 1), so there is no local `main`. We try `origin/<base>`
 * then `<base>`, fetching when needed. Fails closed when nothing resolves.
 */
function resolveBaseRef() {
  const base = process.env.GITHUB_BASE_REF || 'main';
  const candidates = [`origin/${base}`, base];
  for (const ref of candidates) {
    try {
      // Ensure the ref exists locally; fetch it from origin when missing.
      try {
        execSync(`git rev-parse --verify --quiet ${ref}`, {
          cwd: ROOT,
          stdio: ['ignore', 'pipe', 'ignore'],
        });
      } catch {
        execSync(`git fetch origin ${base} --depth=1`, {
          cwd: ROOT,
          stdio: ['ignore', 'pipe', 'ignore'],
        });
      }
      execSync(`git rev-parse --verify ${ref}`, {
        cwd: ROOT,
        stdio: ['ignore', 'pipe', 'ignore'],
      });
      console.log(`Using base ref ${ref} for changelog/changeset check.`);
      return ref;
    } catch {
      // Try next candidate.
    }
  }
  console.error(
    `::error::Cannot resolve base ref "${base}". Fetch it (e.g. actions/checkout with fetch-depth > 0) so the gate can run fail-closed.`,
  );
  process.exit(1);
}

// ---------------------------------------------------------------------------
// 1. Discover changed packages (diff vs resolved base)
// ---------------------------------------------------------------------------
let changedPackages = [];

const baseRef = resolveBaseRef();

try {
  const diffOutput = execSync(`git diff --name-only ${baseRef}..HEAD`, {
    cwd: ROOT,
    encoding: 'utf8',
  }).trim();

  if (diffOutput) {
    const changedFiles = diffOutput.split('\n').filter(Boolean);
    const packageSet = new Set();

    for (const file of changedFiles) {
      // packages/<nome>/anything  OR  apps/<nome>/anything -> package dir = <nome>
      const match = file.match(/^(?:packages|apps)\/([^\/]+)\//);
      if (match) {
        packageSet.add(match[1]);
      }
    }
    changedPackages = [...packageSet];
  }
} catch (error) {
  console.error(`::error::Diff against ${baseRef} failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}

if (changedPackages.length === 0) {
  console.log(
    'CHANGELOG + Changeset enforcement approved: 0 package(s) changed (diff against base is empty — no source changes).',
  );
  process.exit(0);
}

// ---------------------------------------------------------------------------
// 2. Read pending changesets
// ---------------------------------------------------------------------------
const changesetFiles = existsSync(CHANGESET_DIR)
  ? readdirSync(CHANGESET_DIR).filter(
      (f) => f.endsWith('.md') && f !== 'config.json' && f !== 'README.md'
    )
  : [];

const changesetContent = changesetFiles
  .map((f) => readFileSync(join(CHANGESET_DIR, f), 'utf8'))
  .join('\n');

// Extract package names mentioned in changesets (format:
//   '@oktis-works/name': patch)  — also unscoped packages such as
//   'create-okcms': patch, which must never be matched as scoped.
const packagesInChangesets = new Set();
const changesetPackageRegex = /'(@oktis-works\/)?([^']+)'\s*:/g;
let m;
while ((m = changesetPackageRegex.exec(changesetContent)) !== null) {
  packagesInChangesets.add(m[2]);
}

function currentVersionOf(pkgJsonPath) {
  try {
    return JSON.parse(readFileSync(pkgJsonPath, 'utf8')).version;
  } catch {
    return '0.0.0';
  }
}

/** Version of the package on the base ref; null when the ref is unavailable. */
function versionOnMain(pkgJsonPath, baseRef) {
  try {
    const raw = execSync(`git show ${baseRef}:${pkgJsonPath}`, {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return JSON.parse(raw).version ?? null;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// 3. For each changed package, verify changeset AND CHANGELOG
// ---------------------------------------------------------------------------
/** Resolve the on-disk directory for a changed package name (packages/* or apps/*). */
function resolvePkgDir(pkgName) {
  const candidates = [join(PACKAGES_DIR, pkgName), join(APPS_DIR, pkgName)];
  for (const dir of candidates) {
    if (existsSync(join(dir, 'package.json'))) return dir;
  }
  return null;
}

for (const pkgName of changedPackages) {
  const pkgDir = resolvePkgDir(pkgName);
  if (!pkgDir) continue;
  const pkgJsonPath = join(pkgDir, 'package.json');
  const changelogPath = join(pkgDir, 'CHANGELOG.md');
  const pkgJsonRelPath = pkgJsonPath.slice(ROOT.length + 1); // e.g. packages/validation/package.json

  if (!existsSync(pkgJsonPath)) continue;

  let pkgNameFromJson;
  try {
    pkgNameFromJson = JSON.parse(readFileSync(pkgJsonPath, 'utf8')).name;
  } catch {
    continue;
  }

  const shortName = pkgNameFromJson
    ? pkgNameFromJson.replace('@oktis-works/', '')
    : pkgName;

  const pkgVersion = currentVersion(pkgJsonPath);
  const baseVersion = versionOnMain(pkgJsonRelPath, baseRef);
  // A version already bumped relative to main means version-packages ran and
  // consumed the changeset (release branch): the bump + CHANGELOG are the record.
  const consumedBump = baseVersion !== null && baseVersion !== pkgVersion;

  // --- Verification 1: changeset exists (or its bump was already consumed) ---
  if (!packagesInChangesets.has(shortName) && !consumedBump) {
    errors.push({
      package: shortName,
      rule: 'missing-changeset',
      message: `Package "${shortName}" was changed but no changeset in .changeset/*.md declares it, and its version was not bumped relative to main.
Create a changeset: bun run changeset → select "${shortName}" → type (patch/minor/major) → description in English, then consume it with \`bun run version-packages\`.
Without a pending changeset or a consumed bump, the package is not published.`,
    });
  }

  // --- Verification 2: CHANGELOG.md exists and has entry for current version ---
  if (!existsSync(changelogPath)) {
    const relativePkgDir = pkgDir.slice(ROOT.length + 1);
    errors.push({
      package: shortName,
      rule: 'missing-changelog',
      message: `Package "${shortName}" has no CHANGELOG.md.
Create ${relativePkgDir}/CHANGELOG.md with an entry for the current version (e.g. \`## ${currentVersion(pkgJsonPath)}\` + description of the change).
The CHANGELOG is documentation for the consumer — it is not generated automatically by the changeset.`,
    });
  } else {
    const changelogContent = readFileSync(changelogPath, 'utf8');

    if (!changelogContent.includes(`## ${pkgVersion}`)) {
      errors.push({
        package: shortName,
        rule: 'changelog-missing-version-entry',
        message: `Package "${shortName}" has CHANGELOG.md but no entry for the current version "${pkgVersion}".
Add a block \`## ${pkgVersion}\` with \`### Patch Changes\` (or Minor/Major) and describe what changed.
The changeset alone does not write the descriptive text — it must be reviewed and confirmed in the CHANGELOG.`,
      });
    }
  }
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------
if (errors.length > 0) {
  console.error(
    `\nCHANGELOG + Changeset enforcement: ${errors.length} error(s) found\n`
  );
  console.error(
    'Rule: every package change requires a changeset (.changeset/*.md) AND an entry in the package CHANGELOG.md.'
  );
  console.error(
    'The two are mandatory and complementary — never one or the other.\n'
  );

  for (const e of errors) {
    console.error(`  ${e.package} [${e.rule}]`);
    console.error(`     ${e.message}\n`);
  }

  console.error('How to fix:');
  console.error(
    '  1. bun run changeset          → create a changeset for each changed package'
  );
  console.error(
    '  2. Edit the CHANGELOG.md of each changed package, adding an entry for the current version'
  );
  console.error(
    '  3. Commit both before opening/merging the PR'
  );
  process.exit(1);
}

console.log(
  `CHANGELOG + Changeset enforcement approved: ${changedPackages.length} package(s) changed, all with changeset and CHANGELOG.md updated.`
);
