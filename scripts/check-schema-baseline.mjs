#!/usr/bin/env node
// scripts/check-schema-baseline.mjs
//
// The migration runner skips every `core_schema` migration whose version is at or
// below the version `ensureCoreSchema` stamps on a fresh database, because
// `schema.sql` is supposed to be the canonical snapshot of that state. When the
// snapshot and the migrations disagree, the skip is silent: a table that only
// exists in a migration never gets created on a fresh install, and the failure
// surfaces much later — V033 (`field_type_extensions` CHECK) failed exactly this
// way in 3.1.4, revealing that V013's table had never been in the snapshot.
//
// This gate compares both sides: every table created by a core migration at or
// below the baseline must exist in schema.sql.

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(import.meta.dirname, '..');
const MIGRATIONS_DIR = join(ROOT, 'migrations');
const SCHEMA_FILE = join(ROOT, 'packages', 'cms', 'src', 'server', 'db', 'schema', 'schema.sql');
const BOOTSTRAP_FILE = join(ROOT, 'packages', 'cms', 'src', 'server', 'db', 'migrations', 'bootstrap.ts');

function readBaseline() {
  const source = readFileSync(BOOTSTRAP_FILE, 'utf8');
  const match = source.match(/fresh\s*\?\s*'(V\d+)'/);
  if (!match) {
    throw new Error(`Could not read the fresh-database baseline from ${BOOTSTRAP_FILE}`);
  }
  return { label: match[1], version: Number(match[1].replace(/^V/, '')) };
}

function main() {
  const baseline = readBaseline();
  const schema = readFileSync(SCHEMA_FILE, 'utf8');
  const schemaTables = new Set(
    [...schema.matchAll(/CREATE TABLE IF NOT EXISTS\s+([a-z_][a-z0-9_]*)/gi)].map((m) => m[1])
  );

  const problems = [];
  const covered = [];

  for (const file of readdirSync(MIGRATIONS_DIR).sort()) {
    const match = file.match(/^V(\d+)__core__(.+)\.sql$/);
    if (!match) continue;
    const version = Number(match[1]);
    if (version > baseline.version) continue;
    covered.push(file);

    const sql = readFileSync(join(MIGRATIONS_DIR, file), 'utf8');
    for (const table of [...sql.matchAll(/CREATE TABLE IF NOT EXISTS\s+([a-z_][a-z0-9_]*)/gi)].map((m) => m[1])) {
      if (!schemaTables.has(table)) {
        problems.push(`${file} creates "${table}", which schema.sql (baseline ${baseline.label}) does not declare`);
      }
    }
  }

  console.log(
    `Baseline ${baseline.label}: ${covered.length} core migration(s) covered, ${schemaTables.size} table(s) in schema.sql`
  );

  if (problems.length > 0) {
    console.error('\n✗ schema snapshot is behind the migrations it claims to cover:');
    for (const problem of problems) console.error(`  - ${problem}`);
    console.error('\nAdd the missing table(s) to packages/cms/src/server/db/schema/schema.sql.');
    process.exit(1);
  }

  console.log('✓ schema.sql covers every table created by migrations at or below the baseline.');
}

main();
