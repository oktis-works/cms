// @oktis-works/cms - Unified Application Entry Point
// Single Hono app with host-aware routing: API + Admin SPA + Web Rendering

import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { prettyJSON } from 'hono/pretty-json';

import { bootstrap, getEventBus, registerEventAuditLog, type ApplicationLifecycle, resolveExtensionDirectory, runWithTenantTransaction } from './modules/index.js';
import { apiCspMiddleware } from './http/middleware/csp.js';
import { traceMiddleware } from './http/middleware/trace.js';
import { rateLimitMiddleware, loginRateLimitMiddleware } from './http/middleware/rate-limit.js';
import { csrfMiddleware } from './http/middleware/csrf.js';
import { auditMiddleware } from './http/middleware/audit.js';
import { authMiddleware, requirePermission } from './http/middleware/auth.js';

import authRouter from './http/routes/auth/index.js';
import jwksRouter from './http/routes/jwks/index.js';
import contentRouter from './http/routes/content/index.js';
import postsRouter from './http/routes/posts/index.js';
import pagesRouter from './http/routes/pages/index.js';
import healthRouter from './http/routes/health/index.js';
import mediaRouter from './http/routes/media/index.js';

import usersRouter from './http/routes/users/index.js';
import tenantsRouter from './http/routes/tenants/index.js';
import rolesRouter from './http/routes/roles/index.js';
import categoriesRouter from './http/routes/categories/index.js';
import tagsRouter from './http/routes/tags/index.js';
import menusRouter from './http/routes/menus/index.js';
import settingsRouter from './http/routes/settings/index.js';
import pluginsRouter from './http/routes/plugins/index.js';
import themesRouter from './http/routes/themes/index.js';
import buildsRouter from './http/routes/builds/index.js';
import webhooksRouter from './http/routes/webhooks/index.js';
import apiKeysRouter from './http/routes/api-keys/index.js';
import contentTypesRouter from './http/routes/content-types/index.js';
import taxonomiesRouter from './http/routes/taxonomies/index.js';
import fieldGroupsRouter from './http/routes/field-groups/index.js';
import fieldTypesRouter from './http/routes/field-types/index.js';
import blocksRouter from './http/routes/blocks/index.js';
import patternsRouter from './http/routes/patterns/index.js';
import commentsRouter from './http/routes/comments/index.js';
import metricsRouter from './http/routes/metrics/index.js';
import auditLogsRouter from './http/routes/audit-logs/index.js';
import docsRouter from './http/routes/docs/index.js';
import hooksCatalogRouter from './http/routes/hooks/index.js';

import { mountPluginRoutes } from './http/routes/plugins/mount.js';

import { resolveTenantFromHost } from './modules/web/tenant-resolver.js';
import { establishTenantContext } from './modules/index.js';
import { resolveTenantId } from './db/index.js';
import { CMS_VERSION } from '../sdk/validation/index.js';
import { getConfig } from './config/index.js';
import { readThemeBuild, validateStyleManifest } from './modules/themes/runtime/index.js';
import { verifyThemePreviewToken, createDatabaseThemeDataProvider, loadThemeRenderData, createRouter as createWebRouter, renderContentPageAsync, buildThemeSettings, mergePreviewSettings, getPluginBlocks, getPluginPatterns, getPluginAssets, renderAssetTags, renderPluginBlocks, okLoadSiteTimezoneConfig, toSiteSettings, buildJsonLd, resolveThemeAssetPath, contentTypeForAsset, enrichItemsMedia, buildItemUrl, createThemeSdkBridge } from './modules/web/index.js';
import { getHookRegistry } from './modules/plugins/runtime/index.js';
import { SAFE_THEME_NAME_RE } from './modules/web/index.js';
import { checkExtensionCompatibility, validateThemeManifestRender } from '../sdk/validation/index.js';

const app = new Hono();

// Global middleware
app.use('*', traceMiddleware);
app.use('*', apiCspMiddleware);
app.use('*', cors());
app.use('*', logger());
app.use('*', prettyJSON());

// Rate limiting
app.use('/api/v1/auth/login', loginRateLimitMiddleware());
app.use('/api/v1/auth/api-key-login', loginRateLimitMiddleware());
app.use('/api/v1/*', rateLimitMiddleware());

// Health & docs (no auth, no tenant)
app.route('/health', healthRouter);
app.route('/docs', docsRouter);
app.route('/hooks', hooksCatalogRouter);
app.route('/.well-known/jwks.json', jwksRouter);

// Auth routes (public, CSRF on mutations)
app.route('/api/v1/auth', authRouter);

// Runtime config endpoint (public, no auth, no tenant)
app.get('/api/v1/runtime-config', async (c) => {
  const config = getConfig();
  const adminHost = config.app.corsOrigins.find(o => o.includes('admin'))?.replace(/^https?:\/\//, '').split('/')[0] ?? 'admin.localhost';
  return c.json({
    apiBase: '/api',
    webBase: config.app.corsOrigins.find(o => !o.includes('admin')) ?? 'https://www.example.com',
    adminBase: `/admin`,
    locale: 'pt-BR',
    cmsVersion: CMS_VERSION,
    adminHost,
  });
});

// Initialize bootstrap once
let bootPromise: Promise<ApplicationLifecycle> | null = null;
async function ensureBoot() {
  if (!bootPromise) {
    bootPromise = bootstrap();
  }
  await bootPromise;
}

// API routes with tenant + auth
const api = new Hono()
  .use('*', async (c, next) => {
    await ensureBoot();
    await next();
  })
  .use('*', async (c, next) => {
    const tenant = await resolveTenantFromHost(c.req.header('host') || '');
    if (tenant) {
      const tenantId = String(tenant['id']);
      await establishTenantContext(tenantId);
    }
    await next();
  })
  .use('/api/v1/*', csrfMiddleware)
  .use('/api/v1/*', auditMiddleware)
  .use('/api/v1/*', authMiddleware);

api.route('/api/v1/auth', authRouter);
api.route('/api/v1/content', contentRouter);
api.route('/api/v1/posts', postsRouter);
api.route('/api/v1/pages', pagesRouter);
api.route('/api/v1/media', mediaRouter);
api.route('/api/v1/users', usersRouter);
api.route('/api/v1/tenants', tenantsRouter);
api.route('/api/v1/roles', rolesRouter);
api.route('/api/v1/categories', categoriesRouter);
api.route('/api/v1/tags', tagsRouter);
api.route('/api/v1/menus', menusRouter);
api.route('/api/v1/settings', settingsRouter);
api.route('/api/v1/plugins', pluginsRouter);
api.route('/api/v1/themes', themesRouter);
api.route('/api/v1/builds', buildsRouter);
api.route('/api/v1/webhooks', webhooksRouter);
api.route('/api/v1/api-keys', apiKeysRouter);
api.route('/api/v1/content-types', contentTypesRouter);
api.route('/api/v1/taxonomies', taxonomiesRouter);
api.route('/api/v1/field-groups', fieldGroupsRouter);
api.route('/api/v1/field-types', fieldTypesRouter);
api.route('/api/v1/blocks', blocksRouter);
api.route('/api/v1/patterns', patternsRouter);
api.route('/api/v1/comments', commentsRouter);
api.route('/api/v1/metrics', metricsRouter);
api.route('/api/v1/audit-logs', auditLogsRouter);
api.route('/api/v1/hooks', hooksCatalogRouter);

// Plugin routes are dispatched BEFORE the API sub-app: `api.use('/api/v1/*',
// authMiddleware)` answers 401 without a token, so a route declared with
// `public: true` could never be reached when the dispatcher lived inside it.
// The dispatcher applies auth itself to the candidates that require it and
// falls through (`next()`) for paths it does not own, which then reach the
// plugins router below.
mountPluginRoutes(app);

app.route('/', api);

// Admin SPA & Web rendering - host aware
app.use('*', async (c, next) => {
  const host = c.req.header('host') || '';
  const adminHost = 'admin.localhost'; // Default admin host, should come from config

  // Admin host serves SPA
  if (host === adminHost || host.startsWith('admin.')) {
    // Serve admin SPA assets (handled by static file middleware in production)
    // Fall through to SPA fallback
  }
  await next();
});

// SPA fallback for admin host
app.get('*', async (c) => {
  const host = c.req.header('host') || '';
  const adminHost = 'admin.localhost';

  if (host === adminHost || host.startsWith('admin.')) {
    // In production, this serves the built SPA index.html
    // In dev, Vite dev server handles this
    return c.html(`
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <meta name="okcms-api-url" content="${c.req.url.replace(/\/+$/, '')}/api" />
          <title>OkCMS Admin</title>
        </head>
        <body>
          <div id="root"></div>
          <script type="module" src="/admin/assets/index.js"></script>
        </body>
      </html>
    `);
  }

  // Web host - delegate to web renderer
  const themesRoot = resolveExtensionDirectory('theme');
  const tenant = await resolveTenantFromHost(host);
  if (!tenant) {
    return c.json({ error: 'Tenant not found' }, 404);
  }

  const tenantId = String(tenant['id']);
  
  try {
    // Theme active per request from the tenant-scoped database registry.
    const previewToken = c.req.query('preview_token');
    const active = previewToken
      ? await (async () => {
          const preview = verifyThemePreviewToken(previewToken);
          if (!preview || preview.tenantId !== tenantId) throw new Error('Invalid preview token');
          const rows = await getConnection().unsafe(
            'SELECT * FROM themes WHERE id = $1 AND tenant_id = $2 LIMIT 1',
            [preview.themeId, tenantId]
          );
          return { name: rows[0]?.['name'], row: rows[0] };
        })()
      : await (async () => {
          const rows = await getConnection().unsafe(
            `SELECT * FROM themes
             WHERE status = 'ACTIVE' AND tenant_id = $1
             ORDER BY activated_at DESC NULLS LAST, created_at DESC
             LIMIT 1`,
            [tenantId]
          );
          return { name: rows[0]?.['name'], row: rows[0] };
        })();

    if (!active?.name) throw new Error(`No valid active theme exists for tenant "${tenantId}"`);

    const activeTheme = active.name as string;
    const router = createWebRouter(themesRoot, activeTheme, tenantId);
    const resolution = await router.resolve(c.req.path);

    if (!resolution.matched) {
      return c.notFound();
    }

    if (resolution.redirectTo) {
      return c.redirect(resolution.redirectTo, 301);
    }

    // Run with tenant context for the render
    return await runWithTenantTransaction(tenantId, async () => {
      const activeFull = await resolveActiveTheme(themesRoot, tenantId, c.req.query('preview_token'), c.get('userId'));
      const themeData = await loadThemeRenderData(createDatabaseThemeDataProvider(getConnection(), tenantId));
      const [platformBlocks, tenantBlocks, platformPatterns, tenantPatterns] = await Promise.all([
        getPluginBlocks(null),
        getPluginBlocks(tenantId),
        getPluginPatterns(null),
        getPluginPatterns(tenantId),
      ]);
      const themeDataWithPlugins = {
        ...themeData,
        pluginBlocks: [...platformBlocks, ...tenantBlocks].flatMap((entry) => entry.blocks) as unknown as Array<Record<string, unknown>>,
        pluginPatterns: [...platformPatterns, ...tenantPatterns].flatMap((entry) => entry.patterns) as unknown as Array<Record<string, unknown>>,
      };
      const blockCatalog = (themeDataWithPlugins.pluginBlocks as Array<{ type: string; label: string; pluginName: string; rendererPath?: string }>)
        .map((block) => ({
          ...block,
          type: block.type.includes('/') ? block.type : `${block.pluginName}/${block.type}`,
        }));
      const dataBlocks = resolution.data ? (resolution.data['_blocks'] ?? resolution.data['blocks']) : undefined;
      const renderedBlocks = await renderPluginBlocks(
        dataBlocks,
        blockCatalog,
        resolveExtensionDirectory('plugin'),
        (themeDataWithPlugins.pluginPatterns as Array<{ name: string; label: string; pluginName: string; content: string }>)
      );
      const renderData = renderedBlocks === null ? resolution.data : { ...resolution.data, html: renderedBlocks };
      let pluginAssetTags: { head: string; footer: string } | undefined;
      let themePluginAssets: Array<{ kind: 'style' | 'script'; src: string; pluginName: string; version?: string; placement?: 'head' | 'footer'; strategy?: 'blocking' | 'defer' | 'async'; media?: string; integrity?: string; crossOrigin?: string }> = [];
      try {
        const [platformAssets, tenantAssets] = await Promise.all([
          getPluginAssets(null),
          getPluginAssets(tenantId),
        ]);
        const assets = [...platformAssets, ...tenantAssets].flatMap((entry) => entry.assets);
        themePluginAssets = assets;
        pluginAssetTags = renderAssetTags(assets);
      } catch {
        pluginAssetTags = undefined;
      }

      const settingsProvider = createDatabaseThemeDataProvider(getConnection(), tenantId);
      const rawSettings = await settingsProvider.getSettings().catch(() => ({}));
      const timezoneConfig = await okLoadSiteTimezoneConfig(tenantId);
      const manifest = activeFull.row?.['manifest'] as Record<string, unknown> | null;
      const allowedKeys = Array.isArray(manifest?.['settings'])
        ? (manifest['settings'] as unknown[])
            .map((s: unknown) => (s as Record<string, unknown>)['name'])
            .filter((n: unknown): n is string => typeof n === 'string')
        : [];
      const settings = {
        ...toSiteSettings(rawSettings),
        timezone: timezoneConfig.timezoneString ?? 'UTC',
        theme: buildThemeSettings(
          manifest,
          mergePreviewSettings(
            activeFull.row?.['config'] as Record<string, unknown> | null,
            c.req.query('preview_settings'),
            allowedKeys
          ),
          activeFull.parentManifests,
          activeFull.parentConfigs
        ),
      };

      let jsonLd: Record<string, unknown>[] | undefined;
      if (resolution.slug && resolution.contentType && resolution.canonicalPath) {
        const siteUrl = (settings['siteUrl'] as string) || '';
        const canonicalUrl = resolution.canonicalPath && siteUrl ? new URL(resolution.canonicalPath, siteUrl).toString() : '';
        if (canonicalUrl) {
          let parentChain: string[] = [];
          if (resolution.record?.['parent_id']) {
            parentChain = await buildParentChain(getConnection(), tenantId, String(resolution.record['parent_id']));
          }
          jsonLd = buildJsonLd({
            canonicalUrl,
            siteName: settings.siteTitle,
            siteUrl,
            hubBase: resolution.hubBase ?? undefined,
            itemPath: resolution.itemPath ?? undefined,
            parentChain,
            title: (resolution.record?.['title'] as string) ?? '',
            description: (resolution.record?.['seo_description'] as string) ?? (resolution.record?.['excerpt'] as string) ?? settings.siteDescription,
            datePublished: (resolution.record?.['published_at'] as string) ?? undefined,
            dateModified: (resolution.record?.['updated_at'] as string) ?? undefined,
            authorName: (resolution.record?.['author'] as any)?.name ?? undefined,
            imageUrl: (resolution.record?.['featured_image'] as any)?.url ?? undefined,
            contentType: resolution.contentType,
          });
        }
      }

      // Convert EnqueuedAsset[] to ThemePluginAsset[] for theme SDK
      const sdkAssets: Array<{ kind: 'style' | 'script'; src: string; pluginName: string; version?: string; placement?: 'head' | 'footer'; strategy?: 'blocking' | 'defer' | 'async'; media?: string; integrity?: string; crossOrigin?: string }> = themePluginAssets.map((a: any) => ({
        kind: a.kind,
        src: a.src,
        pluginName: a.pluginName,
        version: a.version,
        placement: a.placement,
        strategy: a.strategy,
        media: a.media,
        integrity: a.integrity,
        crossOrigin: a.crossOrigin,
      }));

      const themeSdk = createThemeSdkBridge({
        provider: createDatabaseThemeDataProvider(getConnection(), tenantId),
        context: {
          cmsVersion: CMS_VERSION,
          tenantId,
          locale: String(settings.language ?? 'en'),
          url: c.req.url,
          authenticated: Boolean(c.get('userId')),
          roles: c.get('userRoles') ?? [],
          route: {
            templateKey: resolution.template ?? 'index',
            contentType: resolution.contentType ?? undefined,
            slug: resolution.slug ?? undefined,
            canonicalPath: resolution.canonicalPath ?? undefined,
          },
        },
        blocks: themeDataWithPlugins.pluginBlocks as unknown as any[],
        patterns: themeDataWithPlugins.pluginPatterns as unknown as any[],
        assets: sdkAssets,
      });

      const html = await renderContentPageAsync({
        resolution,
        contentRow: resolution.record as any,
        data: { ...renderData, jsonLd },
        items: [],
        pagination: undefined,
        navigation: undefined,
        settings,
        themeData: themeDataWithPlugins,
        activeTheme,
        themesRoot,
        tenantId,
        pluginAssets: pluginAssetTags,
        themeSdk,
      });

      return c.html(html);
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('[web] Theme request failed:', message);
    const themeFailure = /theme|artifact|manifest|build|preview token|active theme/i.test(message);
    if (themeFailure) {
      return c.json({
        error: 'Theme runtime unavailable',
        code: 'THEME_RUNTIME_INVALID',
        ...(process.env['NODE_ENV'] !== 'production' ? { detail: message } : {}),
      }, 503);
    }
    return c.json({ error: 'Internal server error' }, 500);
  }
});

export default app;
export { app, ensureBoot };

// Factory function for creating the app (used by main.ts and tests)
export function createApp() {
  return app;
}

// Server entry point
export async function startServer(port?: number) {
  const { serve } = await import('@hono/node-server');
  const p = port ?? Number(process.env['PORT'] ?? 3000);
  
  serve({ fetch: app.fetch, port: p }, (info) => {
    console.log(`OkCMS v${CMS_VERSION} running on http://localhost:${info.port}`);
    console.log(`  Admin: http://localhost:${info.port}/admin`);
    console.log(`  API:   http://localhost:${info.port}/api`);
  });
  
  return { stop: () => Promise.resolve() };
}

// Worker mode entry point
export async function startWorker() {
  const { stop } = await import('./jobs/index.js').then(m => m.startPgBossWorker());
  console.log('OkCMS worker started (in-process pg-boss)');
  return { stop };
}

// --- Web rendering helpers (extracted from modules/web/index.ts) ---

import { getConnection } from './db/index.js';

async function resolveActiveTheme(
  themesRoot: string,
  tenantId: string,
  previewToken?: string,
  currentUserId?: string
): Promise<{ name: string; row: Record<string, unknown> | null; parentManifests: Array<Record<string, unknown>>; parentConfigs: Array<Record<string, unknown> | null> }> {
  const preview = previewToken ? verifyThemePreviewToken(previewToken) : null;
  if (previewToken && !preview) throw new Error('Invalid or expired theme preview token');
  if (preview && preview.tenantId !== tenantId) throw new Error('Theme preview token does not belong to the current tenant');
  if (preview && currentUserId && preview.userId !== currentUserId) {
    throw new Error('Theme preview token does not belong to the current user');
  }

  const rows = preview
    ? await getConnection().unsafe(
      'SELECT * FROM themes WHERE id = $1 AND tenant_id = $2 LIMIT 1',
      [preview.themeId, tenantId]
    )
    : await getConnection().unsafe(
      `SELECT * FROM themes
       WHERE status = 'ACTIVE' AND tenant_id = $1
       ORDER BY activated_at DESC NULLS LAST, created_at DESC
       LIMIT 1`,
      [tenantId]
    );
  const row = (rows as unknown as Array<Record<string, unknown>>)[0];
  if (!row) throw new Error(`No valid active theme exists for tenant "${tenantId}"`);

  const name = row['name'];
  if (typeof name !== 'string' || !SAFE_THEME_NAME_RE.test(name) || !(await import('node:fs')).existsSync((await import('node:path')).join(themesRoot, name))) {
    throw new Error(`Theme files are missing or unsafe for tenant "${tenantId}"`);
  }
  const manifest = row['manifest'] as Record<string, unknown> | null;
  let filesystemManifest: Record<string, unknown>;
  try {
    filesystemManifest = JSON.parse((await import('node:fs')).readFileSync((await import('node:path')).join(themesRoot, name, 'theme.json'), 'utf8')) as Record<string, unknown>;
  } catch {
    throw new Error(`Theme manifest is missing or invalid on disk for "${name}"`);
  }
  if (stableJson(manifest) !== stableJson(filesystemManifest)) {
    throw new Error(`Theme manifest drift detected for "${name}"; synchronize the database with the filesystem`);
  }
  const manifestIssues = [
    ...checkExtensionCompatibility('theme', manifest ?? {}, CMS_VERSION).map((issue) => issue.message),
    ...validateThemeManifestRender(manifest ?? {}),
    ...validateStyleManifest(filesystemManifest as never, (await import('node:path')).join(themesRoot, name)),
  ];
  if (manifestIssues.length > 0) throw new Error(`Invalid theme manifest for "${name}": ${manifestIssues.join('; ')}`);

  const parentManifests: Array<Record<string, unknown>> = [];
  const parentConfigs: Array<Record<string, unknown> | null> = [];
  let parentName = manifest?.['parent'] as string | undefined;
  const visited = new Set<string>([name]);
  while (parentName) {
    if (!SAFE_THEME_NAME_RE.test(parentName)) throw new Error(`Unsafe parent theme name "${parentName}"`);
    if (visited.has(parentName)) throw new Error(`Theme inheritance cycle detected at "${parentName}"`);
    visited.add(parentName);
    const parentRows = await getConnection().unsafe(
      `SELECT manifest, config FROM themes WHERE name = $1 AND tenant_id = $2 LIMIT 1`,
      [parentName, tenantId]
    );
    const parentManifest = parentRows[0]?.['manifest'] as Record<string, unknown> | null;
    if (!parentManifest) throw new Error(`Missing parent theme "${parentName}" for tenant "${tenantId}"`);
    const parentDir = (await import('node:path')).join(themesRoot, parentName);
    let parentFilesystemManifest: Record<string, unknown>;
    try {
      parentFilesystemManifest = JSON.parse((await import('node:fs')).readFileSync((await import('node:path')).join(parentDir, 'theme.json'), 'utf8')) as Record<string, unknown>;
    } catch {
      throw new Error(`Parent theme files are missing or invalid for "${parentName}"`);
    }
    if (stableJson(parentManifest) !== stableJson(parentFilesystemManifest)) {
      throw new Error(`Theme manifest drift detected for parent "${parentName}"; synchronize the database with the filesystem`);
    }
    const parentIssues = [
      ...checkExtensionCompatibility('theme', parentManifest, CMS_VERSION).map((issue) => issue.message),
      ...validateThemeManifestRender(parentManifest),
      ...validateStyleManifest(parentFilesystemManifest as never, parentDir),
    ];
    if (parentIssues.length > 0) throw new Error(`Invalid parent theme manifest for "${parentName}": ${parentIssues.join('; ')}`);
    parentManifests.push(parentManifest);
    parentConfigs.push((parentRows[0]?.['config'] as Record<string, unknown> | null) ?? null);
    parentName = parentManifest['parent'] as string | undefined;
  }
  return { name, row, parentManifests, parentConfigs };
}

function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b)).map(([key, entry]) => `${JSON.stringify(key)}:${stableJson(entry)}`).join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

async function buildParentChain(
  sql: any,
  tenantId: string,
  parentId: string | null
): Promise<string[]> {
  const chain: string[] = [];
  let currentId: string | null = parentId;
  const visited = new Set<string>();

  while (currentId) {
    if (visited.has(currentId)) break;
    visited.add(currentId);
    const rows = await sql.unsafe('SELECT id, slug, parent_id FROM content WHERE id = $1 AND tenant_id = $2', [currentId, tenantId]);
    const row = rows[0] as { id: string; slug: string; parent_id: string | null } | undefined;
    if (!row) break;
    chain.unshift(row.slug);
    currentId = row.parent_id ?? null;
  }
  return chain;
}