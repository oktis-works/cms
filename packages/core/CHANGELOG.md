# @oktis-works/core

## 1.0.23

### Patch Changes

- Updated dependencies
  - @oktis-works/config@3.1.2
  - @oktis-works/validation@1.0.15
  - @oktis-works/theme-runtime@1.0.16

## 1.0.22

### Patch Changes

- Updated dependencies
  - @oktis-works/validation@1.0.14
  - @oktis-works/theme-runtime@1.0.15

## 1.0.21

### Patch Changes

- Parse `field_definitions.config` JSON string returned by postgres.js (jsonb column not auto-parsed for this specific table) to ensure validation and admin UI work correctly.
- Updated dependencies
- Updated dependencies
  - @oktis-works/theme-runtime@1.0.14
  - @oktis-works/validation@1.0.13

## 1.0.20

### Patch Changes

- Updated dependencies
  - @oktis-works/validation@1.0.12
  - @oktis-works/theme-runtime@1.0.13

## 1.0.19

### Patch Changes

- Updated dependencies
  - @oktis-works/config@3.1.1

## 1.0.18

### Patch Changes

- Updated dependencies
  - @oktis-works/validation@1.0.11
  - @oktis-works/theme-runtime@1.0.12

## 1.0.17

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @oktis-works/database@1.0.4
  - @oktis-works/validation@1.0.10
  - @oktis-works/theme-runtime@1.0.11

## 1.0.16

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @oktis-works/config@3.1.0
  - @oktis-works/validation@1.0.9
  - @oktis-works/theme-runtime@1.0.10

## 1.0.15

### Patch Changes

- Use the shared config instance (`getConfig`) in bootstrap, Redis, plugin loading, queue producer and web-auth middleware, so every module verifies JWTs with the same RS256 keys instead of generating a separate dev key pair.
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @oktis-works/auth@1.0.1
  - @oktis-works/config@3.0.0
  - @oktis-works/validation@1.0.8
  - @oktis-works/database@1.0.3
  - @oktis-works/theme-runtime@1.0.9

## 1.0.14

### Patch Changes

- Updated dependencies
  - @oktis-works/validation@1.0.7
  - @oktis-works/theme-runtime@1.0.8

## 1.0.13

### Patch Changes

- Updated dependencies
  - @oktis-works/database@1.0.2

## 1.0.12

### Patch Changes

- Updated dependencies
  - @oktis-works/validation@1.0.6
  - @oktis-works/theme-runtime@1.0.7

## 1.0.11

### Patch Changes

- Updated dependencies
  - @oktis-works/database@1.0.1

## 1.0.10

### Patch Changes

- Updated dependencies
  - @oktis-works/validation@1.0.5
  - @oktis-works/theme-runtime@1.0.6

## 1.0.9

### Patch Changes

- Removed MySQL/MariaDB references from database provider abstraction.
  
  Changes:
  - Removed MySQL/MariaDB from supported providers list
  - Simplified RLS capability reporting to PostgreSQL only
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @oktis-works/auth@1.0.0
  - @oktis-works/config@2.0.0
  - @oktis-works/database@1.0.0
  - @oktis-works/validation@1.0.4
  - @oktis-works/theme-runtime@1.0.5

## 1.0.8

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @oktis-works/auth@0.9.8
  - @oktis-works/database@0.16.13

## 1.0.7

### Patch Changes

- Updated dependencies [6d252fa]
  - @oktis-works/validation@1.0.3
  - @oktis-works/theme-runtime@1.0.4

## 1.0.6

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.16.12

## 1.0.5

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.16.11

## 1.0.4

### Patch Changes

- fix(release): apply gap corrections for v1.0.4 — remove duplicate test files (`.js` in favor of `.ts`), remove duplicate API route files (`index.js` in favor of `index.ts`), consolidate Vitest config to `vitest.config.ts`, migrate ESLint to Oxlint, remove tag-based publish trigger (publish only via PR merge to main), and align AGENTS.md with the PR-driven release flow.
- Updated dependencies
  - @oktis-works/validation@1.0.2
  - @oktis-works/types@1.0.3
  - @oktis-works/config@1.0.2
  - @oktis-works/database@0.16.10
  - @oktis-works/auth@0.9.7
  - @oktis-works/plugin-runtime@0.8.6
  - @oktis-works/theme-runtime@1.0.3

## 1.0.3

### Patch Changes

- Fix tenant context propagation, typed settings visibility, theme manifest reconciliation, preview security, timezone-aware rendering, and SEO/feed output across the API, Admin, core, database, theme SDK, types, and web packages.
- Updated dependencies
  - @oktis-works/database@0.16.9
  - @oktis-works/types@1.0.2
  - @oktis-works/theme-runtime@1.0.2

## 1.0.2

### Patch Changes

- fix: harden tenant settings, provider-neutral public rendering, theme hydration, and release configuration workflows
- Updated dependencies
  - @oktis-works/database@0.16.8

## 1.0.1

### Patch Changes

- chore: v1.0.1 patch release

  - Add island hydration support to default theme (entry-client.tsx)
  - Theme default now fully supports hydration: 'islands' with client entry
  - No breaking changes, patch version bump for all packages
- Updated dependencies
  - @oktis-works/auth@0.9.6
  - @oktis-works/config@1.0.1
  - @oktis-works/database@0.16.7
  - @oktis-works/plugin-runtime@0.8.5
  - @oktis-works/theme-runtime@1.0.1
  - @oktis-works/types@1.0.1
  - @oktis-works/validation@1.0.1

## 1.0.0

### Major Changes

- Replace legacy theme rendering with isolated React/Solid theme artifacts and a request-scoped Theme SDK bridge. Remove string templates, legacy theme migrations, implicit framework resolution, and public CMS signature output.

### Patch Changes

- Updated dependencies
  - @oktis-works/config@1.0.0
  - @oktis-works/theme-runtime@1.0.0
  - @oktis-works/types@1.0.0
  - @oktis-works/validation@1.0.0
  - @oktis-works/auth@0.9.5
  - @oktis-works/database@0.16.6
  - @oktis-works/plugin-runtime@0.8.4

## 0.20.2

### Patch Changes

- Complete the tenant-scoped theme system correction, including secure preview, validated inheritance, atomic compiled artifacts, provider compatibility, and public rendering hardening.
- Updated dependencies
  - @oktis-works/config@0.7.4
  - @oktis-works/database@0.16.5
  - @oktis-works/theme-runtime@0.14.2
  - @oktis-works/types@0.11.2
  - @oktis-works/validation@0.9.2

## 0.20.1

### Patch Changes

- Release v0.42.2: fix publish workflow tag checkout, add theme-builder README with sourcemap docs, fix CI trigger-publish to use actual tag ref
- Updated dependencies
  - @oktis-works/auth@0.9.3
  - @oktis-works/config@0.7.3
  - @oktis-works/database@0.16.4
  - @oktis-works/plugin-runtime@0.8.3
  - @oktis-works/theme-runtime@0.14.1
  - @oktis-works/types@0.11.1
  - @oktis-works/validation@0.9.1

## 0.20.0

### Minor Changes

- Complete the compiled-theme addenda.

  Expose engine/build status in the Admin Themes screen, add hydration payloads
  and client-asset validation, cache artifacts by mtime, cover the React/Solid
  route matrix and golden template HTML, and start theme watchers in the
  monorepo `bun run dev`.

### Patch Changes

- Updated dependencies
  - @oktis-works/theme-runtime@0.14.0

## 0.19.0

### Minor Changes

- Add compiled React and Solid theme render engines.

  Themes can now declare `render.engine: "react" | "solid"` and export a
  server bundle that is built on the host by `okcms theme:build` (Vite SSR,
  `dist/theme-build.json` + `dist/server/entry.js`). Template themes keep the
  existing string-template path unchanged. `okcms dev` watches compiled themes
  and rebuilds them on save, while production deploys the host-built artifact.

### Patch Changes

- Updated dependencies
  - @oktis-works/types@0.11.0
  - @oktis-works/validation@0.9.0
  - @oktis-works/theme-runtime@0.13.0
  - @oktis-works/config@0.7.2
  - @oktis-works/database@0.16.3
  - @oktis-works/plugin-runtime@0.8.2

## 0.18.2

### Patch Changes

- Fix tenant context establishment during bootstrap and rate-limit store initialization

  - Establish default tenant context in core bootstrap before syncing plugins
  - Establish default tenant context in API and Worker entry points after bootstrap
  - Fix rate-limit store to always return valid MemoryStore fallback when Redis unavailable
  - Replace @ts-ignore with @ts-expect-error in rate-limit middleware

## 0.18.1

### Patch Changes

- Updated dependencies [f2d3d8d]
- Updated dependencies [8ee30e4]
  - @oktis-works/config@0.7.1
  - @oktis-works/database@0.16.2

## 0.18.0

### Minor Changes

- Security remediation (audit items 1-7, 9-14):

  - JWT: migrate signing to RS256 with `kid` + JWKS endpoint (`/.well-known/jwks.json`), key rotation with grace period, and dev/test ephemeral key fallback; add `validateProductionConfig()` to reject default `JWT_SECRET`, missing DB SSL, and insecure cookies in production.
  - Rate limiting: replace in-memory Map with Redis sorted sets (`ratelimit:{key}`, TTL = window + 30s) and keep an in-memory fallback only when Redis is unavailable.
  - Plugin admin components: sandbox rendering through a Web Worker + Comlink host (`PluginWorkerHost`) instead of trusting plugin JSX in the main thread.
  - CSP: add Content-Security-Policy middleware for API (`default-src 'none'`), admin, and web surfaces.
  - Tenant context: remove the process-wide `_fallbackContext`; `getCurrentTenantIdSync()` and friends now throw outside an established context to prevent cross-tenant leakage.
  - CSRF: require a protocol in `TRUSTED_ORIGINS` entries (host-only entries are rejected).
  - Theme resolution: log and fail loudly when a requested preview theme cannot be resolved; validate every parent theme manifest with `validateManifestV2` and abort the inheritance chain on invalid manifests.
  - `X-Powered-By` header is now opt-in via `EXPOSE_POWERED_BY` (default off).

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @oktis-works/config@0.7.0
  - @oktis-works/database@0.16.1
  - @oktis-works/plugin-runtime@0.8.1

## 0.17.0

### Minor Changes

- Add generic plugin infrastructure for vertical plugins (ecommerce, marketplace, LMS, etc.):

  **@oktis-works/core:**
  - New `web-auth` module with `webAuthMiddleware` for resolving authenticated users on public web app (themes SSR)
  - `runWithUserContext` / `getCurrentUserIdSync()` / `getCurrentUserRolesSync()` / `getCurrentUserTenantIdSync()` for sync access to user context
  - Middleware integrates with existing tenant resolution, sets both `app.current_tenant_id` and `app.current_user_id` in Postgres via `runWithTenantTransaction`

  **@oktis-works/database:**
  - `runWithTenantTransaction` now accepts optional `userId` parameter to set `app.current_user_id` for RLS
  - New `rls-helpers.ts` with `createUserRlsPolicy()` and `createTenantUserRlsPolicy()` for plugin migrations
  - Migration `V028__core__user_rls_support.sql` adds `current_user_id()` SQL function

  **@oktis-works/web:**
  - Integrated `webAuthMiddleware` after tenant resolution (optional, non-blocking)
  - Request context now includes `userId`, `userEmail`, `tenantId`, `userRoles`

  **Plugin SDK (documented in PLUGIN.md):**
  - `api.addRoute()` with `requireAuth` and `requiredPermissions` for public/authenticated plugin routes
  - `api.addThemeDataProvider()` for injecting user data (orders, cart, etc.) into theme templates
  - `theme:data:user` hook for render-time data injection
  - RLS helpers for per-user data isolation in plugin tables
  - New permissions: `routes:register`, `theme-data:provide`

  This is a minor version bump (0.38.0 → 0.39.0) as it adds new APIs without breaking changes.

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.16.0

## 0.16.5

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.15.5

## 0.16.4

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.15.4

## 0.16.3

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.15.3

## 0.16.2

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.15.2

## 0.16.1

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.15.1

## 0.16.0

### Minor Changes

- # Dynamic URL Hierarchy (v0.37.0)

  ## Features

  ### Phase 1: Dynamic URL Hierarchy
  - **Hub pages per content type**: Any published page can be designated as a listing hub for any content type with `hasArchive` (via `metadata.hub_type`). The page's slug becomes the URL base (e.g., `/blog/`, `/projects/`).
  - **Hierarchical URLs**: Content items support `parent_id` for nested URLs (e.g., `/projects/cliente-a/projeto-1`). Walk-up validation ensures parent chain matches URL segments.
  - **Persistent redirects**: `url_redirects` table stores exact and prefix redirects for slug changes, parent changes, and hub page renames (prefix: `/old-base/*` → `/new-base/*`).
  - **Legacy compatibility**: `postsPage`/`page_for_posts` still work for type `post`; dynamic hubs take precedence.

  ### Phase 2: Head SEO
  - `<link rel="canonical">` and `<meta property="og:url">` emitted from `resolution.canonicalPath`.
  - Meta description fix: now uses `page.seo_description` → `page.excerpt` → `siteDescription` (was global only).

  ### Phase 3: Sitemap
  - `GET /sitemap.xml` lists hub pages + published items with canonical URLs.
  - Excludes redirect sources; pagination (`?page=N`) uses canonical self.

  ### Phase 4: JSON-LD + Breadcrumbs
  - Schema.org entities: `BlogPosting` (post), `WebPage` (page), `CreativeWork` (custom).
  - `BreadcrumbList` from hub base + parent chain: `Home → Hub → Parent1 → Item`.
  - Injected via `<script type="application/ld+json">` in `single.astro` and `page.astro`.

  ### Phase 5: RSS/Atom Feeds
  - `GET /{hubBase}/feed` (RSS 2.0 default, `?format=atom` for Atom 1.0).
  - Auto-discovers hub type via `metadata.hub_type`, lists published items ordered by `published_at DESC`.

  ## Admin UI
  - **Reading Settings**: Hub pages table (add/remove type + page) with prefix redirect on page rename.
  - **Content Editor**: Parent select dropdown (same type, published, excludes self/descendants, max depth 5).
  - i18n keys for hub pages and parent select.

  ## Templates
  - All default templates use `{{url}}` for canonical links (no hardcoded `/blog/`).
  - `single.astro` and `page.astro` inject JSON-LD.
  - CLI `okcms init` produces byte-identical theme.

  ## Migrations
  - `V027__core__content_parent_and_hub.sql` (Postgres/MySQL/MariaDB): `parent_id` + `url_redirects` table.

  ## Documentation
  All packages updated with READMEs covering Phase 1-5 integration.

### Patch Changes

- Updated dependencies
  - @oktis-works/config@0.6.6
  - @oktis-works/database@0.15.0
  - @oktis-works/plugin-runtime@0.8.0
  - @oktis-works/types@0.10.0
  - @oktis-works/validation@0.8.2

## 0.15.6

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.14.8

## 0.15.5

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.14.7

## 0.15.4

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.14.6

## 0.15.3

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.14.5

## 0.15.2

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.14.4

## 0.15.1

### Patch Changes

- Complete the provider-aware migration lifecycle, CLI database workflows, generated MySQL and MariaDB assets, audit safeguards, and GPL-2.0-or-later licensing metadata.
- Updated dependencies
  - @oktis-works/config@0.6.5
  - @oktis-works/database@0.14.3
  - @oktis-works/plugin-runtime@0.7.3
  - @oktis-works/types@0.9.4
  - @oktis-works/validation@0.8.1

## 0.15.0

### Minor Changes

- Unify standard and custom content fields across definitions, persistence, editing, validation, and theme delivery.

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.14.2
  - @oktis-works/validation@0.8.0
  - @oktis-works/plugin-runtime@0.7.2
  - @oktis-works/types@0.9.3

## 0.14.2

### Patch Changes

- Harden plugin registration, permissions, tenancy, lifecycle reconciliation, admin extension loading, and public rendering.
- Updated dependencies
  - @oktis-works/plugin-runtime@0.7.1
  - @oktis-works/types@0.9.2

## 0.14.1

### Patch Changes

- Fix theme lifecycle, preview, rendering, security, tenant scoping, configuration validation, SDK contracts, pagination, and runtime inheritance behavior.
- Updated dependencies
  - @oktis-works/database@0.14.1
  - @oktis-works/types@0.9.1

## 0.14.0

### Minor Changes

- ### Features

  - **Phase 5 - Polish, Tests & Documentation**
    - **Unit Tests**: ThemeService coverage >90% (validation, inheritance, export/import)
    - **API Integration Tests**: Config validation, export/import, history, restore
    - **E2E Tests**: Playwright tests for full customizer flow (load → edit → preview → save → export → import → history restore)
    - **Visual Regression Tests**: Screenshots for customizer states
    - **Documentation**: Complete `THEME.md` with manifest.settings schema, all 21 field types, inheritance, conditional logic, tabs/groups, API endpoints, CLI
    - **Migration Guide**: `docs/THEME_MIGRATION.md` for legacy theme migration
    - **CHANGELOG**: Updated with all changes

  ### Testing

  - Unit tests for ThemeService validation, inheritance, export/import
  - API integration tests for config endpoints
  - Playwright E2E tests for full customizer flow
  - Visual regression tests with Chromatic/pixelmatch

  ### Documentation

  - `THEME.md` - Complete theme development guide
  - `docs/THEME_MIGRATION.md` - Legacy theme migration guide
  - Updated `CHANGELOG.md`

## 0.13.0

### Minor Changes

- ### Features

  - **Theme Config Export/Import**: Export theme config as JSON file, import with validation (merge/replace modes)
  - **Config History/Versioning**: Automatic history tracking via `theme_config_versions` table, with REST API for history and restore
  - **Permission `theme:customize`**: New granular permission for theme config operations (separate from `theme:update`)
  - **Audit Log**: Automatic history entries on config changes with user tracking
  - **Restore Defaults**: One-click reset to manifest defaults

  ### Database

  - New migration `V022__core__theme_config_history.sql` creates `theme_config_versions` table with RLS

  ### API

  - `GET /themes/:id/config/export` - Export config as downloadable JSON
  - `POST /themes/:id/config/import` - Import config with merge/replace modes
  - `GET /themes/:id/config/history` - Paginated config history
  - `POST /themes/:id/config/restore` - Restore specific version
  - `POST /themes/:id/config/restore-defaults` - Reset to manifest defaults

  ### Permissions

  - New `theme:customize` permission added to TENANT_ADMIN role
  - Config routes (`PATCH/GET/POST /themes/:id/config/*`) now require `theme:customize` instead of `theme:update`

## 0.12.0

### Minor Changes

- ### Features

  - **Theme Customizer Phase 3**: Advanced UI/UX features for theme customization
    - **Conditional Logic**: Fields now show/hide based on `conditionalLogic` in manifest (reuses `isFieldVisible` from FieldRenderer)
    - **Tabs/Accordion Groups**: Fields with `group` property render as tabs (multiple groups) or accordion (single group/ungrouped)
    - **Parent/Child Theme Inheritance**: `buildThemeSettings` now accepts `parentManifest` for deep merge (parent defaults → child defaults → child config)
    - **Group Ordering**: Groups sorted by `groupOrder`, fields by `sort_order`

  - **Web Runtime**: Updated `buildThemeSettings` to accept optional `parentManifest` for deep merge inheritance
  - **Web Server**: Fetches parent theme manifest and passes to `buildThemeSettings`
  - **CLI**: `theme:create` generates example settings with `group` and `groupOrder`

  ### Related

  - Theme Customizer now supports complex field layouts with conditional visibility
  - Parent/child theme inheritance works for settings (child inherits parent defaults, overrides with own)
  - Theme customizer UI adapts to field group structure automatically

## 0.11.5

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.14.0

## 0.11.4

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.13.1

## 0.11.3

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.13.0

## 0.11.2

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.12.1

## 0.11.1

### Patch Changes

- Fix plugin runtime sync failure in published installs

  The plugin loader (`packages/core/src/plugin/load.ts`) resolved
  `@oktis-works/plugin-runtime` through a CommonJS `require()`. The published
  package is ESM-only (`"type": "module"`) and its dependency's `exports` map
  only exposes `import`/`types` conditions, so resolution always failed at
  runtime with:

  `[plugins] sync unavailable (tenant:...): ResolveMessage: Cannot find module
  '@oktis-works/plugin-runtime' from .../core/dist/plugin/load.js`

  The loader now uses a native dynamic `import()`, which resolves under the
  `import` export condition. `bunx okcms start` boots cleanly again.

## 0.11.0

### Minor Changes

- Implement timezone system (WP-style) and fix dev command user creation

  - Added okForceUtcRuntime, okDate, okCurrentTime, okGetTimezoneOffset, okConvertToGmt, okConvertFromGmt, okGetTimezoneAbbreviation, okIsDstActive, okGetCommonTimezones, okGetManualOffsets
  - Bootstrap integration: forces UTC runtime on startup
  - API: okDate(), okCurrentTime(), okGetTimezoneOffset(), okConvertToGmt(), okConvertFromGmt(), okGetTimezoneAbbreviation(), okIsDstActive(), okGetCommonTimezones(), okGetManualOffsets()
  - Database: Migration V018 adds published_at_gmt column for dual date storage (local + GMT)
  - Dual timezone config: IANA city identifiers (DST auto) + manual UTC offsets
  - Settings: timezone_string (IANA) and gmt_offset (manual) with priority: timezone_string > gmt_offset
  - Cache: Config loaded from settings with in-memory cache
  - Tests: 21 new timezone service tests covering DST, offsets, conversions, formatting
  - Fixed dev command user creation flow: prompts for admin email/name/password when no users exist or hash is invalid

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.12.0

## 0.10.3

### Patch Changes

- Updated dependencies [641e556]
  - @oktis-works/database@0.11.0

## 0.10.2

### Patch Changes

- Updated dependencies [7df7caa]
  - @oktis-works/database@0.10.2

## 0.10.1

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.10.1

## 0.10.0

### Minor Changes

- Add WordPress-style timezone system (OK CMS nomenclature)

  - **Core (timezone service)**: New `okForceUtcRuntime()`, `okDate()`, `okCurrentTime()`, `okGetTimezoneOffset()`, `okConvertToGmt()`, `okConvertFromGmt()`, `okGetTimezoneAbbreviation()`, `okIsDstActive()`, `okGetCommonTimezones()`, `okGetManualOffsets()`
  - **Bootstrap integration**: Forces UTC runtime on startup (equivalent to WP's `date_default_timezone_set('UTC')`)
  - **Database**: Migration V018 adds `published_at_gmt` column to content table for dual date storage (local + GMT)
  - **Dual timezone config**: IANA city identifiers (DST auto) + manual UTC offsets
  - **Settings**: `timezone_string` (IANA) and `gmt_offset` (manual) with priority: timezone_string > gmt_offset
  - **Cache**: Config loaded from settings with in-memory cache
  - **Tests**: 21 new timezone service tests covering DST, offsets, conversions, formatting

  Breaking: Requires running migration V018. Default timezone is America/Sao_Paulo.

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.10.0

## 0.9.0

### Minor Changes

- Implement Static Front Page (WP-style), demo content seed, and redesigned default theme

  - **Theme Runtime (core):** Added Static Front Page logic — `resolve('/')` now checks settings `static_front_page` (UUID of a page) and `page_for_posts` (UUID of a page). Falls back to posts archive if unconfigured. Removed hardcoded `isHome: true` priority.
  - **Database (seed):** New `seedDemoContent()` creates 3 pages (home, sobre, blog), 2 posts (primeiro-post, segundo-post), 2 menus (header, footer), and configures reading settings (`static_front_page` + `page_for_posts`). Idempotent via ON CONFLICT.
  - **CLI:** `prepareDb()` and `seed` command now call `seedDemoContent()` automatically — `okcms init` + `okcms start` yields a working site with Home, About, Blog listing, and 2 demo posts.
  - **Admin:** New Settings → Reading page with selects for "Front page" and "Posts page" (populated from published pages). Saves to `reading` settings group.
  - **Default Theme (redesigned):**
    - Removed `home.astro` (no longer hardcoded priority)
    - New specific templates: `page-home.astro`, `page-sobre.astro`, `page-blog.astro`, `post-primeiro-post.astro`, `post-segundo-post.astro`
    - Updated fallbacks: `page.astro`, `single.astro`, `archive.astro`, `index.astro`, `404.astro`
    - Template naming uses hyphen: `type-slug.astro` (e.g., `page-home.astro`)
    - New CSS design system in `src/theme.css` → `dist/theme.css` (engine: css, isolation: manual)
    - Theme settings: siteTitle, siteDescription, contactText
  - **Compatibility:** Breaking change in home resolution — projects without Static Front Page configured now show posts archive instead of `home.astro`. Fallback chain: static_front_page → page_for_posts → posts archive → home.astro (if exists).

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.9.0

## 0.8.0

### Minor Changes

- Simplify the Themes and Plugins admin pages and enforce the single-active-theme lifecycle

  - Themes page: remove the inline theme settings editor and the uninstall action — each theme card now shows only the Activate/Deactivate toggle.
  - Themes lifecycle: deactivation is refused while only one theme exists (an active theme must always remain). Enforced in the theme service and pre-checked in the admin UI, which shows a warning instead of calling the API.
  - Plugins page: read-only listing — installation, update and activation are manual (place plugin files in the project's plugins/ directory and restart via okcms start, pm2 or docker).
  - Remove stale pre-compiled artifacts that shadowed the ThemeManager/PluginManager sources and the themes API route.

## 0.7.0

### Minor Changes

- 12d1963: Core plumbing for editor extensibility (parity E1–E8): getPluginBlocks/getPluginPatterns accessors (lazy plugin-runtime import, never throw), the 'block' location parameter for field groups (field groups can target editor blocks by namespaced type) and getPluginAdminExtensions for the admin extension state.

### Patch Changes

- Updated dependencies [12d1963]
- Updated dependencies [12d1963]
- Updated dependencies [12d1963]
- Updated dependencies
  - @oktis-works/plugin-runtime@0.7.0
  - @oktis-works/types@0.9.0
  - @oktis-works/validation@0.7.0
  - @oktis-works/database@0.8.0
  - @oktis-works/config@0.6.4

## 0.6.1

### Patch Changes

- 562e5c1: Fix fresh-checkout build and admin plugin field rendering

  - plugin-runtime: resolve `@oktis-works/core` at runtime via a non-literal dynamic import in `bootstrapPlugins`, removing the static module reference that broke `tsc` on fresh checkouts (core builds after plugin-runtime and its `dist/` does not exist yet; `require()` is also unavailable in Node ESM).
  - core: replace the self-import `await import('@oktis-works/core')` in `plugin/load.ts` with a relative import of the field type extension service.
  - admin: fix plugin field type loaders (`PluginFieldRenderer`, `PluginFieldConfig`) — signals were read without calling them inside non-reactive `if` branches, so the components never left the loading state; now uses `Switch`/`Match` with `Dynamic`. Also fixes typecheck errors (index signature access, missing `t` prop propagation, `_t` prop name) across `FieldRenderer`.
- Updated dependencies [562e5c1]
  - @oktis-works/plugin-runtime@0.6.1

## 0.6.0

### Minor Changes

- feat: add custom field types via plugins

  - Core: field_type_extensions table, dynamic type registry
  - Plugin Runtime: addFieldType API, manifest fieldTypes[]
  - Admin: dynamic component loading for field config/render
  - Docs: plugin-development.md, PLUGIN.md
  - Example plugin: mermaid-field

  BREAKING CHANGE: none

### Patch Changes

- Updated dependencies
  - @oktis-works/plugin-runtime@0.6.0
  - @oktis-works/types@0.8.0
  - @oktis-works/config@0.6.3
  - @oktis-works/database@0.7.1

## 0.5.15

### Patch Changes

- Updated dependencies
  - @oktis-works/types@0.7.0
  - @oktis-works/database@0.7.0
  - @oktis-works/config@0.6.2
  - @oktis-works/plugin-runtime@0.5.10

## 0.5.14

### Patch Changes

- Updated dependencies
  - @oktis-works/types@0.6.0
  - @oktis-works/database@0.6.0
  - @oktis-works/config@0.6.1
  - @oktis-works/plugin-runtime@0.5.9

## 0.5.13

### Patch Changes

- Updated dependencies [3da0733]
  - @oktis-works/config@0.6.0
  - @oktis-works/database@0.5.8

## 0.5.12

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.5.7

## 0.5.11

### Patch Changes

- Updated dependencies
  - @oktis-works/validation@0.6.0
  - @oktis-works/plugin-runtime@0.5.8
  - @oktis-works/types@0.5.6

## 0.5.10

### Patch Changes

- fix(lint): remove imports/vars não usados que quebravam `bun run lint` no CI

  `eslint .` falhava com 7 erros de `no-unused-vars` em arquivos committados
  (`apps/api/src/index.ts`, `packages/core/src/plugin/load.ts`,
  `packages/plugin-runtime/src/plugin-api-rls.test.ts`) — o gate de lint do CI
  ficava vermelho em qualquer tag. Removidos os símbolos sem uso, sem mudança
  de comportamento.

  Inclui também a limpeza do `apps/web/src/rendering.ts`: `getScopedContainer` e
  `buildTheme` eram helpers exportados porém **nunca consumidos** pelo app
  (duplicavam o style-engine do pacote) — removidos junto com os imports órfãos.
- fix(extensions): `THEMES_DIR` e `OKCMS_THEMES_DIR` apontam para o mesmo diretório

  O web runtime resolvia o diretório de temas com `THEMES_DIR ?? ./themes` (cwd),
  enquanto o core/API usava `OKCMS_THEMES_DIR ?? okcms.config.json ?? ./themes`.
  Dois nomes de env para a mesma coisa, sem ninguém definir o segundo — em apps
  com cwd diferente (worker/e2e) a API olhava um diretório vazio e o `sync`
  "não descobria" nenhum tema.

  Agora o web consome `resolveExtensionDirectory('theme')` do core (fonte única)
  e a função aceita `THEMES_DIR` como alias documentado do canônico
  `OKCMS_THEMES_DIR`. Contrato novo coberto por `project-directories.test.ts`.
- Updated dependencies
  - @oktis-works/plugin-runtime@0.5.7

## 0.5.9

### Patch Changes

- ce6aef8: - **Unificação do manifesto de tema — `theme.json` é o canônico único**: fim da redundância `manifest.json`/`theme.json` (o tema default nascia com o nome legado enquanto `theme:create` já gerava o novo).
    - `okcms init` agora grava `themes/default/theme.json` (antes: `manifest.json`).
    - **Migração automática nos projetos existentes**: os entry points do CLI — `okcms update`, `okcms redeploy` (execução real, nunca `--dry-run`), `okcms dev`, `okcms start`, `okcms theme:build` e `okcms theme:manage` — renomeiam `manifest.json` → `theme.json` onde o legado ainda existe (novo `theme-migrate.ts`: idempotente, nunca sobrescreve um `theme.json` já presente, sem permissão de escrita = tenta na próxima execução).
    - **Fallbacks removidos dos leitores**: `themeManifestPath` (theme-build), `theme:manage --info`, `ThemeLoader` (theme-runtime) e `ThemeService.syncFromDirectory` (core) leem só `theme.json`.
    - `manifest.json` continua canônico apenas para **plugins** (caso legítimo de pacotes npm) — fora deste escopo.

## 0.5.8

### Patch Changes

- 2f2919f: - **Plugins no boot**: novo `bootstrapPlugins` — lê do banco os plugins habilitados (ACTIVATED/RUNNING), chama `register(registry)`, descarrega os desabilitados e isola falhas (plugin quebrado não derruba o boot nem dos outros nem do processo). `core.bootstrap()` chama `syncEnabledPlugins` e cobre API, web e worker num ponto só; ativar/desativar pela API sincroniza o processo na hora.
  - **Loader**: descobre o `manifest.json` gerado pelo scaffold (fallback atrás de `package.json` de pacotes npm).
  - **CLI**: comando `okcms prerender`/SSG removido por completo (comando, wizard, parser e docs do scaffold).
  - **Admin**: `AtGlanceWidget` sem versão de app — Storage vira stat próprio; removidos `lib/version.ts` e a chave i18n `dashboard.widgets.version`.
  - **Docs**: auditoria de promessas falsas em todos os `.md` do projeto e nos templates gerados — exemplo de plugin com hooks reais (`content:query`, `after_publish_content_post`), `plugin:manage/theme:manage --disable` descrito como estado local, `update/redeploy` sem assumir blue/green, SSR-only e "sandbox" não anunciado como isolamento de execução.
- Updated dependencies [2f2919f]
  - @oktis-works/plugin-runtime@0.5.6

## 0.5.7

### Patch Changes

- Correções do sistema de temas (ativação, descoberta, scaffold e customizador):

  - **`updated_at` no banco (crítico)**: a tabela `themes` ganhou `updated_at` (schema + migração `V010__core__harden_themes_lifecycle.sql`), índices `UNIQUE(name)` e o índice parcial de **um único tema ativo por tenant** — as rotas de ativar/desativar/instalar sempre falhavam por coluna inexistente, e `deactivate` referenciava também `deactivated_at`, que nunca existiu.
  - **Fonte única de ativação (crítico)**: o app web resolve o tema ativo **por request** lendo `status = 'ACTIVE'` do banco (fallback para `ACTIVE_THEME`), em vez de uma leitura única no boot — ativar pela tela Temas agora reflete no site sem restart. `ThemeService.activate` desativa os demais numa única sequência, `getActive` ordena por `activated_at DESC`, e a CLI `theme:manage --set-active` grava config **e** banco (mesma verdade).
  - **Fallback `manifest.json` (crítico)**: `syncFromDirectory` e o `ThemeLoader` aceitam `theme.json` **ou** `manifest.json` (o formato legado que o tema default distribuído usa); `theme:manage --info` também. O manifesto do tema default agora declara `type: "theme"`.
  - **Tema default no scaffold (crítico)**: `okcms init` copia `themes/default` pronto (manifesto + 6 templates `.astro` + `dist/theme.css` servível) para o projeto novo — nunca mais diretório `themes/` vazio; re-init não sobrescreve tema editado.
  - **Scaffold de tema no formato do runtime**: `theme:create` gera os templates da hierarquia (`home/index/single/page/archive/404.astro`) **na raiz do tema** com o contexto real (`items`, `content`, `site`), `provides.layouts`, e no engine `css` entrega `dist/theme.css` já servível (nada de `templates/*.html` com `{{#each posts}}` que o web ignora). Docs (`THEME.md`, `theme-development.md`) alinhados.
  - **Dados enriquecidos chegam ao render**: a resolução de rota carrega `data`/`record` vindos do `findByPath` (mídia real + `_terms`) — o web parou de re-consultar a row crua; itens de archive/home ganham enriquecimento de mídia em lote (uma query para a lista inteira).
  - **Tela Temas do admin**: badge usa `status === 'ACTIVE'` (não mais `isActive` inexistente), erros são limpos antes de cada operação, botão **Sincronizar**, **Desinstalar com confirmação**, preview do manifesto quando declarado e **painel de configurações do tema** (`manifest.settings` editável → `PATCH /api/v1/themes/:id/config`), com os defaults sobrescritos pelo config salvo expostos aos templates como `settings.theme`.
  - **API de temas honesta**: `activate`/`DELETE` respondem 404 quando o tema não existe; `install` valida o manifesto (BUSI-022: `type` + `compatibility.okcms`, nome seguro e único) e a listagem não esconde mais linhas do banco quando o diretório está vazio.
  - **Runner de migrações**: `applyMigration` executava o arquivo inteiro — inclusive a seção `-- +migrate Down`, desfazendo a própria migration no mesmo commit; agora executa apenas o bloco Up (`extractUpSection`).
  - **Polimentos**: `lang` do documento vem da setting `language` (fallback `pt-BR`), o `<link>` de `dist/theme.css` só sai quando o arquivo existe (cadeia ativo → `_shared` → `default`), `wireThemeHooks` é aguardado no boot (sem janela sem hooks), cache de templates do renderer com teto FIFO (200) e a página de fallback do tema exibe os dados reais num HTML legível em vez de JSON cru.
- Updated dependencies
  - @oktis-works/database@0.5.6

## 0.5.6

### Patch Changes

- Sidebar: estilos do DashboardLayout agora são `is:global` — os links dinâmicos de content-types (criados por JS) não recebem data-astro-cid e ficavam sem estilo (link dourado padrão, desalinhado); agora são idênticos aos links normais. Modais do field-builder (fb-modal/fb-browse-modal) enquadrados entre a AdminBar e o rodapé com altura ajustável e corpo com scroll. Core: content type CORE `page` com labels em inglês (Pages/Page) — alinhado ao seed V003 (migration V009 corrige bancos existentes com os labels em português).

## 0.5.5

### Patch Changes

- Updated dependencies []:
  - @oktis-works/config@0.5.5
  - @oktis-works/database@0.5.5
  - @oktis-works/plugin-runtime@0.5.5
  - @oktis-works/types@0.5.5
  - @oktis-works/validation@0.5.5

## 0.3.3

### Patch Changes

- Patch alignment 0.3.3 (interactive install prompt + live dependency loader shipped via `@oktis-works/cms`)

## 0.3.2

### Patch Changes

- Patch alignment 0.3.2 (docker build hardening + admin SSR fix shipped via `@oktis-works/cms` and `@oktis-works/ui`)

## 0.3.1

### Patch Changes

- Fix @oktis-works/admin missing bin/admin.js entry point for standalone Astro server

## 0.3.0

### Minor Changes

- Release 0.3.0, aligned with tag v0.3.0: interactive arrow-key menus and English
  output across the `okcms` CLI, plus a third deploy target (simple containers in
  front of the proxy) next to blue/green and PM2.

## 0.2.1

### Minor Changes

- Histórico/rollback unificado, comando deploy (Docker/PM2), docs auto-atualizadas no update/deploy
## 0.2.0

### Patch Changes

- Updated dependencies []:
  - @oktis-works/config@0.2.0
  - @oktis-works/database@0.2.0
  - @oktis-works/plugin-runtime@0.2.0
  - @oktis-works/types@0.2.0

## 0.1.14

### Patch Changes

- Fases A–D do TODO: publisher real nas rotas de conteúdo (publish/unpublish com revisions + eventBus + cache), QueueProducer no core com degradação silenciosa (fila opcional), processamento real de mídia com sharp e build Docker real no worker, renderização real do site público (templates do tema + settings), design-system Solid no @oktis-works/ui (Button/Input/Select/Card/Badge/Modal/Toast/Table/Pagination) consumido pelo admin, fluxo de auth híbrido completo (tokens no body + cookies HttpOnly) e limpeza de legado (rota /me duplicada, stub de validação).
- Updated dependencies []:
  - @oktis-works/config@0.1.14
  - @oktis-works/database@0.1.14
  - @oktis-works/plugin-runtime@0.1.14
  - @oktis-works/types@0.1.14

## 0.1.13

### Patch Changes

- Updated dependencies []:
  - @oktis-works/config@0.1.13
  - @oktis-works/database@0.1.13
  - @oktis-works/plugin-runtime@0.1.13
  - @oktis-works/types@0.1.13

## 0.1.12

### Patch Changes

- F1–F10: Admin panel completo

  - F1 RBAC: seed 5 roles (SUPER_ADMIN, TENANT_ADMIN, EDITOR, AUTHOR, VIEWER); register atribui TENANT_ADMIN ao 1º usuário; login resolve slug→UUID e devolve tenantId no JWT
  - F2 Media: upload local-disk (UPLOAD_DIR), layout tenant/uuid.ext, GET /file público (cache imutável), 25MB, traversal bloqueado
  - F3 Settings: seed 4 configurações (siteTitle, siteDescription, language, timezone) grupo general
  - F4 Admin api-client tipado (AuthApiClient, MediaApiClient, UsersApiClient, SettingsApiClient, ContentApiClient)
  - F5 MediaLibrary: grid, upload drag-and-drop, preview modal, busca, paginação
  - F6 Users: lista com roles, criação com roleId, troca de senha, papel EDITOR
  - F7 Settings: GeneralSettings (siteTitle, siteDescription, language, timezone) com PUT array
  - F8 Dashboard + ContentList (Solid islands), ContentEditor modo edição (?id=), redirect /dashboard → /
  - F9 DashboardLayout: sidebar ativa por pathname, submenu Settings sempre visível, session guard + logout funcional
  - E2E API 25/25 (register/login/RBAC/upload/settings/traversal/content/users/boundaries/401)
  - E2E Admin 13/13 (login/dashboard/media/users/settings/content/logout/session guard)
  - Fix sistêmico jsonb: params crus (driver serializa 1×), boolean via CASE WHEN, tenant_id em media/content
  - Gates: lint ✅ typecheck 0 ✅ 484 testes ✅ build 17/17 ✅
- Updated dependencies []:
  - @oktis-works/database@0.1.12
  - @oktis-works/types@0.1.12
  - @oktis-works/config@0.1.12
  - @oktis-works/plugin-runtime@0.1.12

## 0.1.11

### Patch Changes

- Updated dependencies []:
  - @oktis-works/validation@0.1.11
  - @oktis-works/plugin-runtime@0.1.11
  - @oktis-works/types@0.1.11
  - @oktis-works/config@0.1.11
  - @oktis-works/database@0.1.11

## 0.1.10

### Patch Changes

- Updated dependencies []:
  - @oktis-works/database@0.1.10
  - @oktis-works/config@0.1.10
  - @oktis-works/plugin-runtime@0.1.10
  - @oktis-works/types@0.1.10

## 0.1.9

### Patch Changes

- Updated dependencies []:
  - @oktis-works/database@0.1.9
  - @oktis-works/validation@0.1.9
  - @oktis-works/plugin-runtime@0.1.9
  - @oktis-works/types@0.1.9
  - @oktis-works/config@0.1.9

## 0.1.8

### Patch Changes

- Updated dependencies []:
  - @oktis-works/validation@0.1.8
  - @oktis-works/plugin-runtime@0.1.8
  - @oktis-works/types@0.1.8
  - @oktis-works/config@0.1.8
  - @oktis-works/database@0.1.8

## 0.1.7

### Patch Changes

- Updated dependencies []:
  - @oktis-works/validation@0.1.7
  - @oktis-works/plugin-runtime@0.1.7
  - @oktis-works/types@0.1.7
  - @oktis-works/config@0.1.7
  - @oktis-works/database@0.1.7

## 0.1.6

### Patch Changes

- Updated dependencies []:
  - @oktis-works/validation@0.1.6
  - @oktis-works/plugin-runtime@0.1.6
  - @oktis-works/types@0.1.6
  - @oktis-works/config@0.1.6
  - @oktis-works/database@0.1.6

## 0.1.5

### Patch Changes

- Updated dependencies []:
  - @oktis-works/validation@0.1.5
  - @oktis-works/plugin-runtime@0.1.5
  - @oktis-works/types@0.1.5
  - @oktis-works/config@0.1.5
  - @oktis-works/database@0.1.5

## 0.1.4

### Patch Changes

- Updated dependencies []:
  - @oktis-works/config@0.1.4
  - @oktis-works/validation@0.1.4
  - @oktis-works/database@0.1.4
  - @oktis-works/plugin-runtime@0.1.4
  - @oktis-works/types@0.1.4

## 0.1.3

### Patch Changes

- Updated dependencies []:
  - @oktis-works/validation@0.1.3
  - @oktis-works/plugin-runtime@0.1.3
  - @oktis-works/types@0.1.3
  - @oktis-works/config@0.1.3
  - @oktis-works/database@0.1.3
