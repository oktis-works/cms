#!/usr/bin/env node
// scripts/check-toolchain.mjs
//
// Guarantees a single Bun version is declared everywhere:
//   - packageManager in root package.json
//   - engines.bun lower bound in root package.json
//   - every `bun-version:` in .github/** (workflows + composite actions)
//
// Fails (exit 1) when any of them disagree. This prevents the lockfile from
// being installed under different Bun versions in build vs publish (P1-3).

import { readFileSync, existsSync } from 'node:fs';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const FAIL = [];

function fail(message) {
  FAIL.push(message);
  console.error(`::error::${message}`);
}

function semverLowerBound(range) {
  // Accepts ">=1.4.4", "^1.4.4", "1.4.4", "~1.4.4" → "1.4.4"
  const m = String(range).match(/(\d+)\.(\d+)\.(\d+)/);
  return m ? `${m[1]}.${m[2]}.${m[3]}` : null;
}

function pkgVersionFromManager(packageManager) {
  // "bun@1.4.4" → "1.4.4"
  const m = String(packageManager).match(/@(\d+)\.(\d+)\.(\d+)/);
  return m ? `${m[1]}.${m[2]}.${m[3]}` : null;
}

// --- 1. root package.json ---------------------------------------------------
const rootPkgPath = join(ROOT, 'package.json');
let declared = null;
if (existsSync(rootPkgPath)) {
  const rootPkg = JSON.parse(readFileSync(rootPkgPath, 'utf8'));
  if (rootPkg.packageManager) {
    declared = pkgVersionFromManager(rootPkg.packageManager);
    if (!declared) fail(`packageManager "${rootPkg.packageManager}" is not a valid "bun@X.Y.Z"`);
  }
  if (rootPkg.engines?.bun) {
    const engine = semverLowerBound(rootPkg.engines.bun);
    if (!engine) fail(`engines.bun "${rootPkg.engines.bun}" could not be parsed`);
    else if (declared && engine !== declared) {
      fail(`engines.bun lower bound "${engine}" differs from packageManager "${declared}"`);
    } else if (!declared) {
      declared = engine;
    }
  }
}

// --- 2. every bun-version: in .github/ -------------------------------------
function walkGitHub(dir) {
  const entries = readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      walkGitHub(full);
    } else if (entry.isFile() && (entry.name.endsWith('.yml') || entry.name.endsWith('.yaml'))) {
      const content = readFileSync(full, 'utf8');
      const lines = content.split('\n');
      for (let i = 0; i < lines.length; i++) {
        const m = lines[i].match(/bun-version:\s*(\S+)/);
        if (m) {
          const v = m[1];
          if (declared && v !== declared) {
            fail(`${full}:${i + 1} bun-version "${v}" differs from declared "${declared}"`);
          } else if (!declared) {
            declared = v;
          }
        }
      }
    }
  }
}

const ghDir = join(ROOT, '.github');
if (existsSync(ghDir)) walkGitHub(ghDir);

// --- 3. Report --------------------------------------------------------------
if (!declared) {
  fail('No Bun version declared anywhere (packageManager, engines.bun, bun-version)');
}

if (FAIL.length > 0) {
  console.error(`\nBun toolchain drift detected: ${FAIL.length} disagreement(s).`);
  console.error('Declare a single Bun version (1.4.4) in packageManager, engines.bun and every bun-version:.');
  process.exit(1);
}

console.log(`check-toolchain: OK — single Bun version "${declared}" declared everywhere.`);
