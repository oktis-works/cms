#!/usr/bin/env node
// scripts/check-theme-compatibility.mjs
// Validates that all bundled themes declare okcms compatibility matching
// the product version (root package.json). Exits 1 on mismatch.

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const THEMES_DIR = join(ROOT, 'themes');

function parseVersion(ver) {
  const m = ver.match(/^(\d+)\.(\d+)\.(\d+)/);
  return m ? { major: +m[1], minor: +m[2], patch: +m[3] } : null;
}

function satisfiesThemeCompat(compat, productVersion) {
  // compat looks like "^2.0.0" or ">=2.0.0 <3.0.0"
  // We only check the MAJOR version for simplicity: if product is 2.x.x,
  // theme compat must allow major 2.
  const pv = parseVersion(productVersion);
  if (!pv) return false;

  // Extract major version from compat string
  const majorMatch = compat.match(/(\d+)\.(\d+)\.(\d+)/);
  if (!majorMatch) return false;

  const compatMajor = +majorMatch[1];
  return compatMajor === pv.major;
}

function main() {
  const pkgJson = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
  const productVersion = pkgJson.version;

  console.log(`Product version: ${productVersion}`);

  let errors = 0;

  if (!statSync(THEMES_DIR).isDirectory()) {
    console.error('themes/ directory not found');
    process.exit(1);
  }

  const themeDirs = readdirSync(THEMES_DIR).filter(
    d => statSync(join(THEMES_DIR, d)).isDirectory()
  );

  for (const dir of themeDirs) {
    const themeJsonPath = join(THEMES_DIR, dir, 'theme.json');
    try {
      const themeJson = JSON.parse(readFileSync(themeJsonPath, 'utf8'));
      const compat = themeJson.compatibility?.okcms;
      if (!compat) {
        console.error(`✗ ${dir}: missing compatibility.okcms`);
        errors++;
        continue;
      }
      if (!satisfiesThemeCompat(compat, productVersion)) {
        console.error(
          `✗ ${dir}: compatibility "${compat}" does not match product ${productVersion} (major version mismatch)`
        );
        errors++;
      } else {
        console.log(`✓ ${dir}: ${compat} OK`);
      }
    } catch (e) {
      console.error(`✗ ${dir}: invalid theme.json — ${e.message}`);
      errors++;
    }
  }

  if (errors > 0) {
    console.error(`\n${errors} theme(s) have compatibility mismatch.`);
    console.error('Update theme.json compatibility.okcms to match the product major version.');
    process.exit(1);
  }

  console.log('\nAll themes compatible.');
}

main();