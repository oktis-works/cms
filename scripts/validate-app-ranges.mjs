#!/usr/bin/env node
/**
 * scripts/validate-app-ranges.mjs
 *
 * CI gate: valida que os ranges de pacotes escritos no package.json de um
 * projeto scaffoldado satisfazem as versões publicadas no npm registry.
 *
 * Execução:
 *   node scripts/validate-app-ranges.mjs <caminho-do-projeto>
 *
 * Saídas:
 *   - exit 0: todos os ranges satisfazem as versões do npm
 *   - exit 1: algum range não satisfaz (imprimindo detalhes)
 *
 * Não bloqueia `okcms init` localmente — serve como gate de CI para detectar
 * regressões como o incidente v2.0.6 (create-okcms >=2.0.0 <3.0.0 que não existe
 * no npm, causando ETARGET).
 */

import { execSync } from 'child_process';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';

const ROOT = join(import.meta.dirname, '..');

function npmLatest(name) {
  try {
    const out = execSync(`npm view ${name} version`, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return out || null;
  } catch {
    return null;
  }
}

// Semver range check simplificado: satisfaz se a versão do registry está
// dentro do range. Usamos `npm view` + `semver satisfies` via node -e.
function rangeSatisfies(range, version) {
  try {
    const out = execSync(
      `node -e "const s=require('semver'); console.log(s.satisfies('${version}', '${range}'))"`,
      { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    ).trim();
    return out === 'true';
  } catch {
    return false;
  }
}

const projectDir = process.argv[2] ?? process.cwd();
const pkgPath = join(projectDir, 'package.json');

if (!existsSync(pkgPath)) {
  console.error(`package.json not found: ${pkgPath}`);
  process.exit(1);
}

const manifest = JSON.parse(readFileSync(pkgPath, 'utf8'));
const deps = { ...manifest.dependencies, ...manifest.devDependencies };

const errors = [];
const warnings = [];

for (const [name, range] of Object.entries(deps)) {
  // Só validar pacotes OkCMS + create-okcms (os que gerenciamos no scaffold)
  if (!name.startsWith('@oktis-works/') && name !== 'create-okcms') continue;

  const latest = npmLatest(name);
  if (!latest) {
    warnings.push(`${name}:${range} → npm registry unreachable or package not found`);
    continue;
  }

  const ok = rangeSatisfies(range, latest);
  if (!ok) {
    errors.push(`${name}:${range} → does NOT satisfy npm latest ${latest}`);
  } else {
    console.log(`✓ ${name}:${range} → satisfies npm latest ${latest}`);
  }
}

if (warnings.length > 0) {
  console.warn(`\n${warnings.length} warning(s):`);
  for (const w of warnings) console.warn(`  ! ${w}`);
}

if (errors.length > 0) {
  console.error(`\n${errors.length} error(s):`);
  for (const e of errors) console.error(`  ✗ ${e}`);
  console.error('\nRun `okcms init` again or bump the package version in the scaffold template.');
  process.exit(1);
}

console.log('\nAll package ranges satisfy npm registry versions.');