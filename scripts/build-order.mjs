#!/usr/bin/env node
/**
 * Build packages in dependency order to avoid "Cannot find module" errors.
 * 
 * Dependency graph:
 * 1. validation (no internal deps)
 * 2. types (depends on validation)
 * 3. config (depends on types)
 * 4. database (depends on types, config)
 * 5. auth (depends on types, config, database)
 * 6. plugin-sdk (depends on types)
 * 7. plugin-runtime (depends on types, validation, plugin-sdk)
 * 8. theme-sdk (depends on types)
 * 9. theme-runtime (depends on types, theme-sdk)
 * 10. core (depends on types, config, database, auth, validation, plugin-runtime, theme-runtime)
 * 11. api-client (depends on types)
 * 12. ui (depends on types, validation)
 * 13. cli (depends on types, config, validation, core)
 */

import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const packages = [
  // Level 0: No internal deps
  { dir: 'packages', name: 'validation' },
  // Level 1: Depends on validation
  { dir: 'packages', name: 'types' },
  // Level 2: Depends on types
  { dir: 'packages', name: 'config' },
  // Level 3: Depends on types, config
  { dir: 'packages', name: 'database' },
  // Level 4: Depends on types, config, database
  { dir: 'packages', name: 'auth' },
  // Level 5: Depends on types
  { dir: 'packages', name: 'plugin-sdk' },
  // Level 6: Depends on types, validation, plugin-sdk
  { dir: 'packages', name: 'plugin-runtime' },
  // Level 3/4: Depends on types
  { dir: 'packages', name: 'theme-sdk' },
  // Level 4/5: Depends on types, theme-sdk
  { dir: 'packages', name: 'theme-runtime' },
  // Level 7: Depends on types, config, database, auth, validation,
  // plugin-runtime and theme-runtime (build status reads the artifact)
  { dir: 'packages', name: 'core' },
  { dir: 'packages', name: 'api-client' },
  { dir: 'packages', name: 'ui' },
  // Level 5: Depends on theme-runtime (Vite builds for compiled themes)
  { dir: 'packages', name: 'theme-builder' },
  // Level 6: Depends on theme-runtime + theme-builder
  { dir: 'packages', name: 'cli' },
  // Level 7: Wrapper published as unscoped "create-okcms" (no internal deps at build time)
  { dir: 'packages', name: 'create-okcms' },
  // Apps (built last, depend on all packages above)
  { dir: 'apps', name: 'api' },
  { dir: 'apps', name: 'admin' },
  { dir: 'apps', name: 'web' },
];

async function buildPackage({ dir, name }) {
  const pkgPath = path.join(__dirname, '..', dir, name);
  if (!fs.existsSync(path.join(pkgPath, 'package.json'))) {
    console.log(`⚠️  Skipping ${dir}/${name} - package.json not found`);
    return;
  }
  
  console.log(`\n📦 Building ${dir}/${name}...`);
  try {
    execSync('bun run build', { cwd: pkgPath, stdio: 'inherit' });
    console.log(`✅ ${dir}/${name} built successfully`);
  } catch {
    console.error(`❌ Failed to build ${dir}/${name}`);
    process.exit(1);
  }
}

async function main() {
  console.log('🏗️  Building packages in dependency order...\n');
  
  for (const pkg of packages) {
    await buildPackage(pkg);
  }
  
  console.log('\n🎉 All packages built successfully!');
}

main().catch(console.error);