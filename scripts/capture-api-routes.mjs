#!/usr/bin/env node
/**
 * Capture API v1 routes from apps/api/src/routes + mount prefixes from index.ts
 * Includes factory-generated routes (posts, pages), web app routes, and dual-mounted health
 * Generates route-table.json and empty response fixtures for contract testing
 */

import { readFileSync, writeFileSync, readdirSync, statSync } from 'fs';
import { join, extname } from 'path';

const ROUTES_DIR = 'packages/cms/src/server/http/routes';
const OUTPUT_DIR = 'tests/fixtures/api-routes';

// Mount prefixes from packages/cms/src/server/app.ts
const MOUNT_PREFIXES = {
  'auth': '/api/v1/auth',
  'jwks': '/',  // mounted at root for /.well-known/jwks.json
  'content': '/api/v1/content',
  'posts': '/api/v1/posts',
  'pages': '/api/v1/pages',
  'health': '/health',  // also /api/v1/health
  'users': '/api/v1/users',
  'tenants': '/api/v1/tenants',
  'roles': '/api/v1/roles',
  'media': '/api/v1/media',
  'categories': '/api/v1/categories',
  'tags': '/api/v1/tags',
  'menus': '/api/v1/menus',
  'settings': '/api/v1/settings',
  'plugins': '/api/v1/plugins',
  'themes': '/api/v1/themes',
  'builds': '/api/v1/builds',
  'webhooks': '/api/v1/webhooks',
  'api-keys': '/api/v1/api-keys',
  'content-types': '/api/v1/content-types',
  'taxonomies': '/api/v1/taxonomies',
  'field-groups': '/api/v1/field-groups',
  'field-types': '/api/v1/field-types',
  'blocks': '/api/v1/blocks',
  'patterns': '/api/v1/patterns',
  'comments': '/api/v1/comments',
  'metrics': '/api/v1/metrics',
  'audit-logs': '/api/v1/audit-logs',
  'docs': '/api/v1/docs',
  'hooks': '/api/v1/hooks/catalog',
};

// Factory-generated routes (from shared/content-collection.ts)
const FACTORY_ROUTES = {
  'posts': [
    { method: 'GET', path: '/' },
    { method: 'POST', path: '/' },
    { method: 'GET', path: '/:id' },
    { method: 'PUT', path: '/:id' },
    { method: 'GET', path: '/:id/revisions' },
    { method: 'POST', path: '/:id/revisions/:revisionId/restore' },
    { method: 'DELETE', path: '/:id' },
  ],
  'pages': [
    { method: 'GET', path: '/' },
    { method: 'POST', path: '/' },
    { method: 'GET', path: '/:id' },
    { method: 'PUT', path: '/:id' },
    { method: 'GET', path: '/:id/revisions' },
    { method: 'POST', path: '/:id/revisions/:revisionId/restore' },
    { method: 'DELETE', path: '/:id' },
  ],
};

// Web app routes (from apps/web/src/index.ts)
const WEB_ROUTES = [
  { method: 'GET', path: '/health' },
  { method: 'GET', path: '/:hubBase/feed' },
  { method: 'GET', path: '/robots.txt' },
  { method: 'GET', path: '/sitemap.xml' },
  { method: 'GET', path: '/themes/*' },
  { method: 'GET', path: '*' },
];

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'];

function walk(dir, files = []) {
  for (const file of readdirSync(dir)) {
    const path = join(dir, file);
    if (statSync(path).isDirectory()) {
      walk(path, files);
    } else if (extname(file) === '.ts') {
      files.push(path);
    }
  }
  return files;
}

function extractRoutes(content, filePath) {
  const routes = [];
  const lines = content.split('\n');
  
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    
    // Match: app.get('/path', handler) or router.get('/path', handler)
    for (const method of HTTP_METHODS) {
      const regex = new RegExp(`\\b(app|router|route)\\.${method.toLowerCase()}\\s*\\(\\s*['"]([^'"]+)['"]`);
      const match = line.match(regex);
      if (match) {
        routes.push({
          method,
          path: match[2],
          file: filePath,
          line: i + 1
        });
      }
    }
  }
  
  return routes;
}

function normalizePath(prefix, path) {
  const full = prefix.replace(/\/+$/, '') + '/' + path.replace(/^\/+/, '');
  return full.replace(/\/+/g, '/');
}

function getMountPrefix(filePath) {
  const match = filePath.match(/packages\/cms\/src\/server\/http\/routes\/([^\/]+)/);
  if (match && MOUNT_PREFIXES[match[1]]) {
    return MOUNT_PREFIXES[match[1]];
  }
  return '/';
}

function main() {
  console.log('Scanning API routes...');
  
  const routeFiles = walk(ROUTES_DIR);
  console.log(`Found ${routeFiles.length} route files`);
  
  let allRoutes = [];
  
  // Scan leaf route files
  for (const file of routeFiles) {
    const content = readFileSync(file, 'utf-8');
    const routes = extractRoutes(content, file);
    const prefix = getMountPrefix(file);
    for (const route of routes) {
      route.fullPath = normalizePath(prefix, route.path);
    }
    allRoutes.push(...routes);
  }
  
  // Add factory-generated routes (posts, pages)
  for (const [group, routes] of Object.entries(FACTORY_ROUTES)) {
    const prefix = MOUNT_PREFIXES[group];
    for (const route of routes) {
      allRoutes.push({
        method: route.method,
        path: route.path,
        fullPath: normalizePath(prefix, route.path),
        file: `packages/cms/src/server/http/routes/${group}/index.ts (factory)`,
        line: 0
      });
    }
  }

  // Manually add missing routes that the scanner doesn't find
  const MISSING_ROUTES = [
    // Users extra routes
    { method: 'GET', path: '/me/locale', prefix: '/api/v1/users', file: 'packages/cms/src/server/http/routes/users/index.ts' },
    { method: 'PUT', path: '/me/locale', prefix: '/api/v1/users', file: 'packages/cms/src/server/http/routes/users/index.ts' },
    { method: 'PUT', path: '/:id/password', prefix: '/api/v1/users', file: 'packages/cms/src/server/http/routes/users/index.ts' },
    { method: 'POST', path: '/:id/roles', prefix: '/api/v1/users', file: 'packages/cms/src/server/http/routes/users/index.ts' },
    { method: 'DELETE', path: '/:id/roles/:roleId', prefix: '/api/v1/users', file: 'packages/cms/src/server/http/routes/users/index.ts' },
    
    // Plugins extra routes
    { method: 'GET', path: '/:name/admin-bundle', prefix: '/api/v1/plugins', file: 'packages/cms/src/server/http/routes/plugins/index.ts' },
    { method: 'GET', path: '/runtime', prefix: '/api/v1/plugins', file: 'packages/cms/src/server/http/routes/plugins/index.ts' },
    { method: 'GET', path: '/extensions', prefix: '/api/v1/plugins', file: 'packages/cms/src/server/http/routes/plugins/index.ts' },
    { method: 'POST', path: '/:id/tenants/:tenantId', prefix: '/api/v1/plugins', file: 'packages/cms/src/server/http/routes/plugins/index.ts' },
    { method: 'DELETE', path: '/:id/tenants/:tenantId', prefix: '/api/v1/plugins', file: 'packages/cms/src/server/http/routes/plugins/index.ts' },
    { method: 'POST', path: '/:id/activate', prefix: '/api/v1/plugins', file: 'packages/cms/src/server/http/routes/plugins/index.ts' },
    { method: 'POST', path: '/:id/deactivate', prefix: '/api/v1/plugins', file: 'packages/cms/src/server/http/routes/plugins/index.ts' },
    { method: 'DELETE', path: '/:id', prefix: '/api/v1/plugins', file: 'packages/cms/src/server/http/routes/plugins/index.ts' },
    
    // Webhooks extra routes
    { method: 'GET', path: '/events', prefix: '/api/v1/webhooks', file: 'packages/cms/src/server/http/routes/webhooks/index.ts' },
    { method: 'POST', path: '/:id/rotate', prefix: '/api/v1/webhooks', file: 'packages/cms/src/server/http/routes/webhooks/index.ts' },
    { method: 'GET', path: '/:id/secrets', prefix: '/api/v1/webhooks', file: 'packages/cms/src/server/http/routes/webhooks/index.ts' },
    
    // Themes extra routes
    { method: 'GET', path: '/health', prefix: '/api/v1/themes', file: 'packages/cms/src/server/http/routes/themes/index.ts' },
    { method: 'POST', path: '/:id/preview-token', prefix: '/api/v1/themes', file: 'packages/cms/src/server/http/routes/themes/index.ts' },
    { method: 'POST', path: '/:id/activate', prefix: '/api/v1/themes', file: 'packages/cms/src/server/http/routes/themes/index.ts' },
    { method: 'POST', path: '/:id/deactivate', prefix: '/api/v1/themes', file: 'packages/cms/src/server/http/routes/themes/index.ts' },
    { method: 'PATCH', path: '/:id/config', prefix: '/api/v1/themes', file: 'packages/cms/src/server/http/routes/themes/index.ts' },
    { method: 'DELETE', path: '/:id', prefix: '/api/v1/themes', file: 'packages/cms/src/server/http/routes/themes/index.ts' },
    { method: 'GET', path: '/:id/config/export', prefix: '/api/v1/themes', file: 'packages/cms/src/server/http/routes/themes/index.ts' },
    { method: 'POST', path: '/:id/config/import', prefix: '/api/v1/themes', file: 'packages/cms/src/server/http/routes/themes/index.ts' },
    { method: 'GET', path: '/:id/config/history', prefix: '/api/v1/themes', file: 'packages/cms/src/server/http/routes/themes/index.ts' },
    { method: 'POST', path: '/:id/config/restore', prefix: '/api/v1/themes', file: 'packages/cms/src/server/http/routes/themes/index.ts' },
    { method: 'POST', path: '/:id/config/restore-defaults', prefix: '/api/v1/themes', file: 'packages/cms/src/server/http/routes/themes/index.ts' },
    
    // Tenants
    { method: 'GET', path: '/', prefix: '/api/v1/tenants', file: 'packages/cms/src/server/http/routes/tenants/index.ts' },
    { method: 'POST', path: '/', prefix: '/api/v1/tenants', file: 'packages/cms/src/server/http/routes/tenants/index.ts' },
    { method: 'GET', path: '/:id', prefix: '/api/v1/tenants', file: 'packages/cms/src/server/http/routes/tenants/index.ts' },
    { method: 'PUT', path: '/:id', prefix: '/api/v1/tenants', file: 'packages/cms/src/server/http/routes/tenants/index.ts' },
    { method: 'DELETE', path: '/:id', prefix: '/api/v1/tenants', file: 'packages/cms/src/server/http/routes/tenants/index.ts' },
    
    // Roles
    { method: 'GET', path: '/', prefix: '/api/v1/roles', file: 'packages/cms/src/server/http/routes/roles/index.ts' },
    { method: 'POST', path: '/', prefix: '/api/v1/roles', file: 'packages/cms/src/server/http/routes/roles/index.ts' },
    { method: 'PUT', path: '/:id', prefix: '/api/v1/roles', file: 'packages/cms/src/server/http/routes/roles/index.ts' },
    { method: 'DELETE', path: '/:id', prefix: '/api/v1/roles', file: 'packages/cms/src/server/http/routes/roles/index.ts' },
    
    // JWKS
    { method: 'GET', path: '/.well-known/jwks.json', prefix: '', file: 'packages/cms/src/server/http/routes/jwks/index.ts' },
    { method: 'POST', path: '/auth/rotate-keys', prefix: '', file: 'packages/cms/src/server/http/routes/jwks/index.ts' },
    
    // Docs
    { method: 'GET', path: '/', prefix: '/api/v1/docs', file: 'packages/cms/src/server/http/routes/docs/index.ts' },
    
    // Metrics
    { method: 'GET', path: '/', prefix: '/api/v1/metrics', file: 'packages/cms/src/server/http/routes/metrics/index.ts' },
    
    // Hooks
    { method: 'GET', path: '/catalog', prefix: '/api/v1/hooks', file: 'packages/cms/src/server/http/routes/hooks/index.ts' },
    
    // Categories (legacy)
    { method: 'GET', path: '/', prefix: '/api/v1/categories', file: 'packages/cms/src/server/http/routes/categories/index.ts' },
    { method: 'POST', path: '/', prefix: '/api/v1/categories', file: 'packages/cms/src/server/http/routes/categories/index.ts' },
    { method: 'PUT', path: '/:id', prefix: '/api/v1/categories', file: 'packages/cms/src/server/http/routes/categories/index.ts' },
    { method: 'DELETE', path: '/:id', prefix: '/api/v1/categories', file: 'packages/cms/src/server/http/routes/categories/index.ts' },
    
    // Tags (legacy)
    { method: 'GET', path: '/', prefix: '/api/v1/tags', file: 'packages/cms/src/server/http/routes/tags/index.ts' },
    { method: 'POST', path: '/', prefix: '/api/v1/tags', file: 'packages/cms/src/server/http/routes/tags/index.ts' },
    { method: 'PUT', path: '/:id', prefix: '/api/v1/tags', file: 'packages/cms/src/server/http/routes/tags/index.ts' },
    { method: 'DELETE', path: '/:id', prefix: '/api/v1/tags', file: 'packages/cms/src/server/http/routes/tags/index.ts' },
    
    // Blocks & Patterns
    { method: 'GET', path: '/', prefix: '/api/v1/blocks', file: 'packages/cms/src/server/http/routes/blocks/index.ts' },
    { method: 'GET', path: '/', prefix: '/api/v1/patterns', file: 'packages/cms/src/server/http/routes/patterns/index.ts' },
    
    // Field types
    { method: 'GET', path: '/', prefix: '/api/v1/field-types', file: 'packages/cms/src/server/http/routes/field-types/index.ts' },
    
    // API keys extra
    { method: 'GET', path: '/', prefix: '/api/v1/api-keys', file: 'packages/cms/src/server/http/routes/api-keys/index.ts' },
    { method: 'POST', path: '/', prefix: '/api/v1/api-keys', file: 'packages/cms/src/server/http/routes/api-keys/index.ts' },
    { method: 'DELETE', path: '/:id', prefix: '/api/v1/api-keys', file: 'packages/cms/src/server/http/routes/api-keys/index.ts' },
    
    // Comments
    { method: 'POST', path: '/', prefix: '/api/v1/comments', file: 'packages/cms/src/server/http/routes/comments/index.ts' },
    { method: 'GET', path: '/content/:contentId', prefix: '/api/v1/comments', file: 'packages/cms/src/server/http/routes/comments/index.ts' },
    { method: 'GET', path: '/', prefix: '/api/v1/comments', file: 'packages/cms/src/server/http/routes/comments/index.ts' },
    { method: 'GET', path: '/counts', prefix: '/api/v1/comments', file: 'packages/cms/src/server/http/routes/comments/index.ts' },
    { method: 'PATCH', path: '/:id', prefix: '/api/v1/comments', file: 'packages/cms/src/server/http/routes/comments/index.ts' },
    { method: 'DELETE', path: '/:id', prefix: '/api/v1/comments', file: 'packages/cms/src/server/http/routes/comments/index.ts' },
  ];
  
  for (const route of MISSING_ROUTES) {
    allRoutes.push({
      method: route.method,
      path: route.path,
      fullPath: normalizePath(route.prefix, route.path),
      file: route.file,
      line: 0
    });
  }
  
  // Add web app routes
  for (const route of WEB_ROUTES) {
    allRoutes.push({
      method: route.method,
      path: route.path,
      fullPath: route.path,
      file: 'apps/web/src/index.ts',
      line: 0
    });
  }
  
  // Add health routes at /api/v1/health (dual mount)
  const healthPrefix = '/api/v1/health';
  const healthRoutes = [
    { method: 'GET', path: '/' },
    { method: 'GET', path: '/ready' },
    { method: 'GET', path: '/live' },
  ];
  for (const route of healthRoutes) {
    allRoutes.push({
      method: route.method,
      path: route.path,
      fullPath: normalizePath(healthPrefix, route.path),
      file: 'apps/api/src/routes/health/index.ts (dual mount)',
      line: 0
    });
  }
  
  // Scan app.ts for inline routes
  const indexContent = readFileSync('packages/cms/src/server/app.ts', 'utf-8');
  const indexRoutes = extractRoutes(indexContent, 'packages/cms/src/server/app.ts');
  for (const route of indexRoutes) {
    route.fullPath = normalizePath('', route.path);
  }
  allRoutes.push(...indexRoutes);
  
  // Normalize and deduplicate
  const seen = new Set();
  const uniqueRoutes = [];
  for (const route of allRoutes) {
    const key = `${route.method} ${route.fullPath}`;
    if (!seen.has(key)) {
      seen.add(key);
      uniqueRoutes.push({ ...route });
    }
  }
  
  // Sort by method then path
  uniqueRoutes.sort((a, b) => {
    const methodOrder = { GET: 0, POST: 1, PUT: 2, PATCH: 3, DELETE: 4, OPTIONS: 5, HEAD: 6 };
    const mo = methodOrder[a.method] - methodOrder[b.method];
    if (mo !== 0) return mo;
    return a.fullPath.localeCompare(b.fullPath);
  });
  
  console.log(`Found ${uniqueRoutes.length} unique routes`);
  
  // Generate route table
  const routeTable = {
    capturedAt: new Date().toISOString(),
    totalRoutes: uniqueRoutes.length,
    routes: uniqueRoutes.map(r => ({
      method: r.method,
      path: r.fullPath,
      sourceFile: r.file,
      sourceLine: r.line
    }))
  };
  
  writeFileSync(join(OUTPUT_DIR, 'route-table.json'), JSON.stringify(routeTable, null, 2));
  console.log(`Route table written to ${OUTPUT_DIR}/route-table.json`);
  
  // Generate empty fixtures for each route
  for (const route of uniqueRoutes) {
    const fixtureName = `${route.method.toLowerCase()}${route.fullPath.replace(/\//g, '_').replace(/[^a-z0-9_]/gi, '_')}.json`;
    const fixture = {
      method: route.method,
      path: route.fullPath,
      request: {},
      response: {
        status: 200,
        body: {}
      },
      permissions: [],
      description: `Auto-captured from ${route.file}:${route.line}`
    };
    writeFileSync(join(OUTPUT_DIR, fixtureName), JSON.stringify(fixture, null, 2));
  }
  
  console.log(`Generated ${uniqueRoutes.length} fixture files`);
  
  // Print summary by method
  const byMethod = {};
  for (const route of uniqueRoutes) {
    byMethod[route.method] = (byMethod[route.method] || 0) + 1;
  }
  console.log('\nRoutes by method:');
  for (const [method, count] of Object.entries(byMethod).sort()) {
    console.log(`  ${method}: ${count}`);
  }
  
  // Print by prefix
  const byPrefix = {};
  for (const route of uniqueRoutes) {
    const prefixMatch = route.fullPath.match(/^(\/api\/v1\/[^\/]+|\/health|\/\.well-known\/[^\/]+|\/robots\.txt|\/sitemap\.xml|\/themes|\/\*|:\w+\/feed)/);
    const prefix = prefixMatch ? prefixMatch[1] : 'other';
    byPrefix[prefix] = (byPrefix[prefix] || 0) + 1;
  }
  console.log('\nRoutes by prefix:');
  for (const [prefix, count] of Object.entries(byPrefix).sort()) {
    console.log(`  ${prefix}: ${count}`);
  }
}

main();