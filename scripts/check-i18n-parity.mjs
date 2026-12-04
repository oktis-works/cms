#!/usr/bin/env node
// Locale parity gate for the Admin translations.
//
// - `en` and `pt-BR` must be complete: any missing key fails.
// - Other locales are compared against a checked-in baseline (missing count).
//   The baseline may only shrink: adding keys to `en` without translating them
//   fails CI instead of silently shipping an English label.
//
// Usage: node scripts/check-i18n-parity.mjs [--update-baseline]

import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const LOCALES_DIR = 'packages/cms/src/admin/src/i18n/locales';
const BASELINE_PATH = 'packages/cms/src/admin/src/i18n/i18n-parity-baseline.json';
const STRICT = ['en', 'pt-BR'];

/** Flattens a JSON object into `a.b.c` leaf keys. */
function flatten(value, prefix = '', out = new Map()) {
  for (const [key, entry] of Object.entries(value)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (entry && typeof entry === 'object' && !Array.isArray(entry)) flatten(entry, path, out);
    else out.set(path, entry);
  }
  return out;
}

function readLocale(path) {
  return flatten(JSON.parse(readFileSync(path, 'utf8')));
}

const files = readdirSync(LOCALES_DIR)
  .filter((file) => file.endsWith('.json'))
  .map((file) => file.replace(/\.json$/, ''))
  .sort();

if (files.length === 0) {
  console.error(`✗ no locale files found in ${LOCALES_DIR}`);
  process.exit(1);
}

const reference = readLocale(join(LOCALES_DIR, 'en.json'));
const missingByLocale = {};
const problems = [];

for (const locale of files) {
  if (locale === 'en') continue;
  const keys = readLocale(join(LOCALES_DIR, `${locale}.json`));
  const missing = [...reference.keys()].filter((key) => !keys.has(key));
  const extra = [...keys.keys()].filter((key) => !reference.has(key));
  missingByLocale[locale] = missing.length;

  if (STRICT.includes(locale) && missing.length > 0) {
    problems.push(`${locale}: ${missing.length} missing key(s) — ${missing.slice(0, 8).join(', ')}`);
  }
  if (extra.length > 0) {
    console.warn(`⚠ ${locale}: ${extra.length} key(s) not present in en (ignored)`);
  }
}

const baseline = existsSync(BASELINE_PATH)
  ? JSON.parse(readFileSync(BASELINE_PATH, 'utf8'))
  : {};

if (process.argv.includes('--update-baseline')) {
  const next = Object.fromEntries(
    Object.keys(missingByLocale)
      .sort()
      .map((locale) => [locale, missingByLocale[locale]]),
  );
  writeFileSync(BASELINE_PATH, `${JSON.stringify(next, null, 2)}\n`);
  console.log(`✓ baseline updated — ${Object.keys(next).length} locales, ${BASELINE_PATH}`);
  process.exit(0);
}

for (const [locale, missing] of Object.entries(missingByLocale)) {
  if (STRICT.includes(locale)) {
    if (missing === 0) console.log(`✓ ${locale}: complete`);
    continue;
  }
  const allowed = baseline[locale];
  if (allowed === undefined) {
    problems.push(`${locale}: no baseline entry — run with --update-baseline after translating`);
  } else if (missing > allowed) {
    problems.push(`${locale}: ${missing} missing key(s), baseline allows ${allowed}`);
  } else {
    console.log(`✓ ${locale}: ${missing} missing (baseline ${allowed})`);
  }
}

for (const locale of Object.keys(baseline)) {
  if (!files.includes(locale)) console.warn(`⚠ baseline lists "${locale}" but no file exists`);
}

if (problems.length > 0) {
  console.error('\n✗ i18n parity failed:');
  for (const problem of problems) console.error(`  - ${problem}`);
  process.exit(1);
}

console.log(`\n✓ i18n parity ok — ${files.length} locales`);
