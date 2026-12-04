#!/usr/bin/env node
/**
 * scripts/validate-env-fields.mjs
 *
 * Valida que o `.env.example` gerado pelo scaffold contém todas as chaves
 * declaradas em `ENV_FIELDS` (env-schema.ts), e que não há chaves órfãs no
 * exemplo que não estejam no catálogo.
 *
 * Uso:
 *   node scripts/validate-env-fields.mjs <caminho-do-projeto>
 *
 * Saída:
 *   - exit 0: todas as chaves de ENV_FIELDS estão no .env.example
 *   - exit 1: há chaves faltando ou órfãs
 */

import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

const ROOT = join(import.meta.dirname, '..');

// Importa ENV_FIELDS diretamente do source (via dynamic import para evitar
// problemas de tipo em .mjs)
async function loadEnvFields() {
  const mod = await import(join(ROOT, 'packages/cms/src/cli/env-schema.ts'));
  return mod.ENV_FIELDS || [];
}

function parseEnvExample(text) {
  const keys = new Set();
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx > 0) {
      keys.add(trimmed.slice(0, eqIdx));
    }
  }
  return keys;
}

const projectDir = process.argv[2] ?? process.cwd();
const envExamplePath = join(projectDir, '.env.example');

if (!existsSync(envExamplePath)) {
  console.error(`.env.example not found: ${envExamplePath}`);
  process.exit(1);
}

const envExampleText = readFileSync(envExamplePath, 'utf-8');
const exampleKeys = parseEnvExample(envExampleText);

const envFields = await loadEnvFields();
const schemaKeys = new Set(envFields.map((f) => f.key));

const missing = [];
const orphan = [];

for (const key of schemaKeys) {
  if (!exampleKeys.has(key)) missing.push(key);
}
for (const key of exampleKeys) {
  if (!schemaKeys.has(key)) orphan.push(key);
}

let errors = 0;

if (missing.length > 0) {
  errors += missing.length;
  console.error(`\n✗ ${missing.length} key(s) from ENV_FIELDS are MISSING in .env.example:`);
  for (const k of missing) console.error(`  - ${k}`);
}

if (orphan.length > 0) {
  errors += orphan.length;
  console.error(`\n✗ ${orphan.length} key(s) in .env.example are ORPHANS (not in ENV_FIELDS):`);
  for (const k of orphan) console.error(`  - ${k}`);
}

if (errors === 0) {
  console.log(`✓ All ${schemaKeys.size} ENV_FIELDS keys are present in .env.example.`);
  console.log(`✓ No orphan keys found.`);
  process.exit(0);
} else {
  console.error(`\n✗ ${errors} error(s) found. Run \`okcms init\` again or update .env.example manually.`);
  process.exit(1);
}