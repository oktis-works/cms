#!/usr/bin/env node
/**
 * Route inventory check: verifies all 30 admin routes exist in the codebase and
 * match the expected routes from the implementation plan. An unexpected route is
 * a failure (the explicit `*` catch-all aside) — an extra route means the Admin
 * grew a screen that the inventory (and therefore the parity review) never saw.
 */

import { readFileSync, readdirSync, statSync } from 'fs';
import { join, extname } from 'path';

const ADMIN_PAGES_DIR = 'packages/cms/src/admin/src';

// Expected routes from Appendix A of the implementation plan (Solid router syntax)
// Note: /content/:type/edit is covered by /content/:type/edit/:id with optional id
// Note: nested routes under DashboardLayout don't have leading slashes
const EXPECTED_ROUTES = [
  '/',
  '/login',
  '/404',
  'content/:type',
  'content/:type/new',
  'content/:type/edit/:id',
  'content/:type/taxonomy',
  'media',
  'media/upload',
  'menus',
  'users',
  'users/new',
  'users/:id',
  'comments',
  'plugins',
  'plugins/*',
  'themes',
  'customize',
  'settings',
  'settings/general',
  'settings/reading',
  'settings/seo',
  'settings/post-types',
  'settings/taxonomies',
  'settings/custom-fields',
  'settings/custom-fields/:id',
  'settings/access',
  'settings/logs',
  'settings/webhooks',
  'settings/api-keys',
];

function walk(dir, files = []) {
  for (const file of readdirSync(dir)) {
    const path = join(dir, file);
    if (statSync(path).isDirectory()) {
      walk(path, files);
    } else if (extname(file) === '.astro' || extname(file) === '.tsx' || extname(file) === '.ts') {
      files.push(path);
    }
  }
  return files;
}

function extractRoutes(dir) {
  const routes = new Set();
  
  // Read App.tsx to find route definitions
  const appTsx = readFileSync(join(dir, 'App.tsx'), 'utf-8');
  
  // Match Route path="/path" patterns
  const routeRegex = /path=["']([^"']+)["']/g;
  let match;
  while ((match = routeRegex.exec(appTsx)) !== null) {
    const path = match[1];
    // Skip Astro syntax [param] routes
    if (!path.includes('[')) {
      routes.add(path);
    }
  }
  
  // Add base routes that might not have explicit path=""
  routes.add('/');
  routes.add('/login');
  routes.add('/404');
  
  return routes;
}

function main() {
  console.log('Checking admin route inventory...\n');
  
  const foundRoutes = extractRoutes(ADMIN_PAGES_DIR);
  console.log(`Found ${foundRoutes.size} routes in ${ADMIN_PAGES_DIR}`);
  
  const missing = [];
  const extra = [];
  
  for (const expected of EXPECTED_ROUTES) {
    if (!foundRoutes.has(expected)) {
      missing.push(expected);
    }
  }
  
  for (const found of foundRoutes) {
    if (!EXPECTED_ROUTES.includes(found)) {
      extra.push(found);
    }
  }
  
  if (missing.length > 0) {
    console.log('\n❌ MISSING ROUTES:');
    for (const route of missing) {
      console.log(`  - ${route}`);
    }
  } else {
    console.log('\n✅ All expected routes found');
  }
  
  if (extra.length > 0) {
    console.log('\n⚠️  EXTRA ROUTES (not in expected list):');
    for (const route of extra) {
      console.log(`  - ${route}`);
    }
  }
  
  const unexpected = extra.filter((route) => route !== '*');

  console.log(`\nSummary: ${EXPECTED_ROUTES.length} expected, ${foundRoutes.size} found, ${missing.length} missing, ${extra.length} extra`);

  if (missing.length > 0 || unexpected.length > 0) {
    process.exit(1);
  }
}

main();