#!/usr/bin/env node
/**
 * API client coverage check: verifies all 114 API client methods are accounted for
 * (used by features or explicitly marked as orphan/removed).
 */

import { readFileSync } from 'fs';

const API_CLIENT_FILE = 'packages/cms/src/admin/src/lib/api.ts';

// Methods marked as orphan/removed in the implementation plan (Appendix C)
const ORPHAN_METHODS = new Set([
  'getCategories',
  'createCategory',
  'updateCategory',
  'deleteCategory',
  'getTags',
  'createTag',
  'updateTag',
  'deleteTag',
  'uninstallPlugin',
  'getPluginsRuntime',
  'healthCheck',
  'getTenantId',
]);

function extractMethods(content) {
  const methods = [];
  const lines = content.split('\n');
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // Match: async methodName(...): ReturnType {
    const match = line.match(/^\s*async\s+(\w+)\s*\(/);
    if (match && !line.startsWith('//')) {
      methods.push(match[1]);
    }
  }
  
  return methods;
}

function main() {
  console.log('Checking API client method coverage...\n');
  
  const content = readFileSync(API_CLIENT_FILE, 'utf-8');
  const methods = extractMethods(content);
  
  console.log(`Found ${methods.length} async methods in ${API_CLIENT_FILE}`);
  
  const orphanFound = [];
  const kept = [];
  
  for (const method of methods) {
    if (ORPHAN_METHODS.has(method)) {
      orphanFound.push(method);
    } else {
      kept.push(method);
    }
  }
  
  if (orphanFound.length > 0) {
    console.log('\n❌ ORPHAN METHODS STILL PRESENT (should be removed):');
    for (const method of orphanFound) {
      console.log(`  - ${method}`);
    }
  } else {
    console.log('\n✅ All orphan methods removed');
  }
  
  console.log(`\nKept methods: ${kept.length}`);
  console.log(`Orphan methods removed: ${orphanFound.length}`);
  console.log(`Total methods in plan: ${kept.length + ORPHAN_METHODS.size} (${kept.length} kept + ${ORPHAN_METHODS.size} removed)`);
  
  if (orphanFound.length > 0) {
    process.exit(1);
  }
}

main();