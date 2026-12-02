# @oktis-works/api

## 1.0.14

### Patch Changes

- Make the product work outside the monorepo, in development and in production.
  
  The CLI resolved nothing explicitly: each of the four apps re-derived the
  project root from its own working directory and silently fell back to defaults,
  `okcms start` launched everything through `bunx` (ignoring the project
  lockfile and requiring npm at boot), the theme watchers started twice, and a
  crashed app left the launcher hanging. A scaffolded project did not declare its
  own theme toolchain either, so theme builds depended on how the installer
  happened to hoist dependencies.
  
  - `project-context.ts` resolves the project root, themes, plugins, media root
    and ports once; the CLI passes `cwd`, `OKCMS_PROJECT_DIR`,
    `OKCMS_THEMES_DIR`, `OKCMS_PLUGINS_DIR` and `UPLOAD_DIR` to every child, and a
    project that declares the OkCMS packages but has no `okcms.config.json` fails
    loudly instead of serving an empty themes directory.
  - `app-command.ts` runs the installed entry point; `bunx` is only a loud
    fallback. The pm2 ecosystem template does the same.
  - The scaffold declares `theme-builder`, `theme-runtime` and `theme-sdk` with
    ranges anchored on each package's own published version.
  - `okcms plugin:build` bundles a plugin's admin components into a
    self-contained ESM module, served by the API at
    `GET /plugins/:name/admin-bundle`; the published Admin imports it by URL,
    because the `@/plugins` Vite alias only exists in monorepo development. This
    is what makes custom field components render in a scaffolded project.
  - `UPLOAD_DIR` defaults to `.data/storage` resolved against the project root in
    both the API and the worker, so media no longer lands in two different places.
- Updated dependencies
  - @oktis-works/config@3.1.2
  - @oktis-works/validation@1.0.15
  - @oktis-works/core@1.0.23

## 1.0.13

### Patch Changes

- Updated dependencies
  - @oktis-works/validation@1.0.14
  - @oktis-works/core@1.0.22

## 1.0.12

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @oktis-works/core@1.0.21
  - @oktis-works/validation@1.0.13

## 1.0.11

### Patch Changes

- Updated dependencies
  - @oktis-works/validation@1.0.12
  - @oktis-works/core@1.0.20

## 1.0.10

### Patch Changes

- Updated dependencies
  - @oktis-works/config@3.1.1
  - @oktis-works/core@1.0.19

## 1.0.9

### Patch Changes

- Updated dependencies
  - @oktis-works/validation@1.0.11
  - @oktis-works/core@1.0.18

## 1.0.8

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @oktis-works/database@1.0.4
  - @oktis-works/validation@1.0.10
  - @oktis-works/core@1.0.17

## 1.0.7

### Patch Changes

- Validate JWT_KEYS at API boot: FATAL exit in production if missing or invalid RS256 key pair, WARNING in development. Prevents silent auth failure when JWT_KEYS is absent.
- Updated dependencies
- Updated dependencies
  - @oktis-works/config@3.1.0
  - @oktis-works/validation@1.0.9
  - @oktis-works/core@1.0.16

## 1.0.6

### Patch Changes

- Share one config instance across auth routes, JWKS, CSRF and the auth middleware, fixing the 401 returned by protected content routes after a successful login when JWT_KEYS was absent. The rate limiter now verifies RS256 tokens with the same key set (the old JWT_SECRET HMAC could never validate them).
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @oktis-works/auth@1.0.1
  - @oktis-works/config@3.0.0
  - @oktis-works/core@1.0.15
  - @oktis-works/validation@1.0.8
  - @oktis-works/database@1.0.3

## 1.0.5

### Patch Changes

- Updated dependencies
  - @oktis-works/validation@1.0.7
  - @oktis-works/core@1.0.14

## 1.0.4

### Patch Changes

- Updated dependencies
  - @oktis-works/database@1.0.2
  - @oktis-works/core@1.0.13

## 1.0.3

### Patch Changes

- Updated dependencies
  - @oktis-works/validation@1.0.6
  - @oktis-works/core@1.0.12

## 1.0.2

### Patch Changes

- Updated dependencies
  - @oktis-works/database@1.0.1
  - @oktis-works/core@1.0.11

## 1.0.1

### Patch Changes

- Updated dependencies
  - @oktis-works/validation@1.0.5
  - @oktis-works/core@1.0.10

## 1.0.0

### Major Changes

- Removed public auth register route and hardened auth responses.
  
  Changes:
  - Removed public POST /api/v1/auth/register route
  - /auth/login returns 401 invalid_credentials / 500 internal_error with error codes
  - /auth/refresh returns 401 no_active_session instead of 400
  - Rate limiting applied to /auth/refresh
  - CSRF middleware no longer exempts removed /register route
  - AUTH_COOKIE_DOMAIN defaults to 'localhost' in dev

### Patch Changes

- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @oktis-works/auth@1.0.0
  - @oktis-works/config@2.0.0
  - @oktis-works/core@1.0.9
  - @oktis-works/database@1.0.0
  - @oktis-works/validation@1.0.4

## 0.20.0

### Minor Changes

- Remove public POST /auth/register route (security: anonymous users could self-register as TENANT_ADMIN). User creation remains CLI-only via okcms dev / user:create (createUserAccount). Standardize auth responses with error codes: /auth/login returns 401 invalid_credentials / 500 internal_error, /auth/refresh returns 401 no_active_session instead of 400 Missing refresh token. Apply AuthError typed handling to /auth/api-key-login, /auth/logout, /auth/me. Add rate limiting to /auth/refresh. Set AUTH_COOKIE_DOMAIN default to 'localhost' in dev. Remove CSRF exemption for removed /auth/register route.

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @oktis-works/auth@0.9.8
  - @oktis-works/database@0.16.13
  - @oktis-works/core@1.0.8

## 0.19.11

### Patch Changes

- Updated dependencies [6d252fa]
  - @oktis-works/validation@1.0.3
  - @oktis-works/core@1.0.7

## 0.19.10

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.16.12
  - @oktis-works/core@1.0.6

## 0.19.9

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.16.11
  - @oktis-works/core@1.0.5

## 0.19.8

### Patch Changes

- fix(release): apply gap corrections for v1.0.4 — remove duplicate test files (`.js` in favor of `.ts`), remove duplicate API route files (`index.js` in favor of `index.ts`), consolidate Vitest config to `vitest.config.ts`, migrate ESLint to Oxlint, remove tag-based publish trigger (publish only via PR merge to main), and align AGENTS.md with the PR-driven release flow.
- Updated dependencies
  - @oktis-works/validation@1.0.2
  - @oktis-works/types@1.0.3
  - @oktis-works/config@1.0.2
  - @oktis-works/database@0.16.10
  - @oktis-works/auth@0.9.7
  - @oktis-works/core@1.0.4

## 0.19.7

### Patch Changes

- Fix tenant context propagation, typed settings visibility, theme manifest reconciliation, preview security, timezone-aware rendering, and SEO/feed output across the API, Admin, core, database, theme SDK, types, and web packages.
- Updated dependencies
  - @oktis-works/core@1.0.3
  - @oktis-works/database@0.16.9
  - @oktis-works/types@1.0.2

## 0.19.6

### Patch Changes

- fix: harden tenant settings, provider-neutral public rendering, theme hydration, and release configuration workflows
- Updated dependencies
  - @oktis-works/core@1.0.2
  - @oktis-works/database@0.16.8

## 0.19.5

### Patch Changes

- chore: v1.0.1 patch release

  - Add island hydration support to default theme (entry-client.tsx)
  - Theme default now fully supports hydration: 'islands' with client entry
  - No breaking changes, patch version bump for all packages
- Updated dependencies
  - @oktis-works/auth@0.9.6
  - @oktis-works/config@1.0.1
  - @oktis-works/core@1.0.1
  - @oktis-works/database@0.16.7
  - @oktis-works/types@1.0.1
  - @oktis-works/validation@1.0.1

## 0.19.4

### Patch Changes

- Updated dependencies
  - @oktis-works/config@1.0.0
  - @oktis-works/core@1.0.0
  - @oktis-works/types@1.0.0
  - @oktis-works/validation@1.0.0
  - @oktis-works/auth@0.9.5
  - @oktis-works/database@0.16.6

## 0.19.3

### Patch Changes

- Updated dependencies
  - @oktis-works/auth@0.9.4

## 0.19.2

### Patch Changes

- Complete the tenant-scoped theme system correction, including secure preview, validated inheritance, atomic compiled artifacts, provider compatibility, and public rendering hardening.
- Updated dependencies
  - @oktis-works/config@0.7.4
  - @oktis-works/core@0.20.2
  - @oktis-works/database@0.16.5
  - @oktis-works/types@0.11.2
  - @oktis-works/validation@0.9.2

## 0.19.1

### Patch Changes

- Updated dependencies
  - @oktis-works/auth@0.9.3
  - @oktis-works/config@0.7.3
  - @oktis-works/core@0.20.1
  - @oktis-works/database@0.16.4
  - @oktis-works/types@0.11.1
  - @oktis-works/validation@0.9.1

## 0.19.0

### Minor Changes

- Complete the compiled-theme addenda.

  Expose engine/build status in the Admin Themes screen, add hydration payloads
  and client-asset validation, cache artifacts by mtime, cover the React/Solid
  route matrix and golden template HTML, and start theme watchers in the
  monorepo `bun run dev`.

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.20.0
  - @oktis-works/auth@0.9.2

## 0.18.3

### Patch Changes

- Updated dependencies
  - @oktis-works/types@0.11.0
  - @oktis-works/validation@0.9.0
  - @oktis-works/core@0.19.0
  - @oktis-works/auth@0.9.1
  - @oktis-works/config@0.7.2
  - @oktis-works/database@0.16.3

## 0.18.2

### Patch Changes

- Fix tenant context establishment during bootstrap and rate-limit store initialization

  - Establish default tenant context in core bootstrap before syncing plugins
  - Establish default tenant context in API and Worker entry points after bootstrap
  - Fix rate-limit store to always return valid MemoryStore fallback when Redis unavailable
  - Replace @ts-ignore with @ts-expect-error in rate-limit middleware
- Updated dependencies
  - @oktis-works/core@0.18.2

## 0.18.1

### Patch Changes

- f2d3d8d: Fix rate-limit store initialization: `getStore()` now guarantees a non-null
  store by falling back to `MemoryStore` when Redis is unavailable, and
  `initRedisClient()` is called explicitly in the API boot before rate-limit
  middleware is registered. This prevents `TypeError: null is not an object
  (evaluating '(await getStore()).consume')` on `/api/v1/*` routes when Redis
  is not yet ready.
- Updated dependencies [f2d3d8d]
- Updated dependencies [8ee30e4]
  - @oktis-works/config@0.7.1
  - @oktis-works/database@0.16.2
  - @oktis-works/core@0.18.1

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
  - @oktis-works/auth@0.9.0
  - @oktis-works/config@0.7.0
  - @oktis-works/core@0.18.0
  - @oktis-works/database@0.16.1

## 0.17.6

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.17.0
  - @oktis-works/database@0.16.0
  - @oktis-works/auth@0.8.6

## 0.17.5

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.15.5
  - @oktis-works/core@0.16.5

## 0.17.4

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.15.4
  - @oktis-works/core@0.16.4

## 0.17.3

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.15.3
  - @oktis-works/core@0.16.3

## 0.17.2

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.15.2
  - @oktis-works/core@0.16.2

## 0.17.1

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.15.1
  - @oktis-works/core@0.16.1

## 0.17.0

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
  - @oktis-works/auth@0.8.5
  - @oktis-works/config@0.6.6
  - @oktis-works/core@0.16.0
  - @oktis-works/database@0.15.0
  - @oktis-works/types@0.10.0
  - @oktis-works/validation@0.8.2

## 0.16.10

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.14.8
  - @oktis-works/core@0.15.6

## 0.16.9

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.14.7
  - @oktis-works/core@0.15.5

## 0.16.8

### Patch Changes

- Updated dependencies
  - @oktis-works/auth@0.8.4

## 0.16.7

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.14.6
  - @oktis-works/core@0.15.4

## 0.16.6

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.14.5
  - @oktis-works/core@0.15.3

## 0.16.5

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.14.4
  - @oktis-works/core@0.15.2

## 0.16.4

### Patch Changes

- Complete the provider-aware migration lifecycle, CLI database workflows, generated MySQL and MariaDB assets, audit safeguards, and GPL-2.0-or-later licensing metadata.
- Updated dependencies
  - @oktis-works/auth@0.8.3
  - @oktis-works/config@0.6.5
  - @oktis-works/core@0.15.1
  - @oktis-works/database@0.14.3
  - @oktis-works/types@0.9.4
  - @oktis-works/validation@0.8.1

## 0.16.3

### Patch Changes

- Unify standard and custom content fields across definitions, persistence, editing, validation, and theme delivery.
- Updated dependencies
  - @oktis-works/core@0.15.0
  - @oktis-works/database@0.14.2
  - @oktis-works/validation@0.8.0
  - @oktis-works/auth@0.8.2
  - @oktis-works/types@0.9.3

## 0.16.2

### Patch Changes

- Harden plugin registration, permissions, tenancy, lifecycle reconciliation, admin extension loading, and public rendering.
- Updated dependencies
  - @oktis-works/types@0.9.2
  - @oktis-works/core@0.14.2

## 0.16.1

### Patch Changes

- Fix theme lifecycle, preview, rendering, security, tenant scoping, configuration validation, SDK contracts, pagination, and runtime inheritance behavior.
- Updated dependencies
  - @oktis-works/core@0.14.1
  - @oktis-works/database@0.14.1
  - @oktis-works/types@0.9.1

## 0.16.0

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

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.14.0
  - @oktis-works/auth@0.8.1

## 0.15.0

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

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.13.0
  - @oktis-works/auth@0.8.0

## 0.14.6

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.12.0
  - @oktis-works/auth@0.7.10

## 0.14.5

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.14.0
  - @oktis-works/auth@0.7.9
  - @oktis-works/core@0.11.5

## 0.14.4

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.13.1
  - @oktis-works/core@0.11.4

## 0.14.3

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.13.0
  - @oktis-works/auth@0.7.8
  - @oktis-works/core@0.11.3

## 0.14.2

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.12.1
  - @oktis-works/core@0.11.2

## 0.14.1

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.11.1

## 0.13.7

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @oktis-works/core@0.11.0
  - @oktis-works/database@0.12.0
  - @oktis-works/auth@0.7.7

## 0.13.6

### Patch Changes

- Updated dependencies [641e556]
  - @oktis-works/database@0.11.0
  - @oktis-works/auth@0.7.6
  - @oktis-works/core@0.10.3

## 0.13.5

### Patch Changes

- Updated dependencies [7df7caa]
  - @oktis-works/database@0.10.2
  - @oktis-works/core@0.10.2

## 0.13.4

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.10.1
  - @oktis-works/core@0.10.1

## 0.13.3

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.10.0
  - @oktis-works/database@0.10.0
  - @oktis-works/auth@0.7.5

## 0.13.2

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.9.0
  - @oktis-works/database@0.9.0
  - @oktis-works/auth@0.7.4

## 0.13.1

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.8.0
  - @oktis-works/auth@0.7.3

## 0.13.0

### Minor Changes

- 12d1963: New editor extension endpoints (parity E1–E8): GET /api/v1/plugins/extensions (merged manifest + runtime admin extension state with plugin namespacing and dedupe), GET /api/v1/blocks and GET /api/v1/patterns (editor-agnostic catalogs merging manifest declarations with runtime registrations — no tables, entries exist while plugins are active).

### Patch Changes

- Updated dependencies [12d1963]
- Updated dependencies [12d1963]
- Updated dependencies [12d1963]
- Updated dependencies
  - @oktis-works/core@0.7.0
  - @oktis-works/types@0.9.0
  - @oktis-works/validation@0.7.0
  - @oktis-works/database@0.8.0
  - @oktis-works/auth@0.7.2
  - @oktis-works/config@0.6.4

## 0.12.1

### Patch Changes

- Updated dependencies [562e5c1]
  - @oktis-works/core@0.6.1

## 0.12.0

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
  - @oktis-works/core@0.6.0
  - @oktis-works/types@0.8.0
  - @oktis-works/auth@0.7.1
  - @oktis-works/config@0.6.3
  - @oktis-works/database@0.7.1

## 0.11.0

### Minor Changes

- Fix version bump: release 0.15.0 instead of reusing 0.14.0 tag.

### Patch Changes

- Updated dependencies
  - @oktis-works/auth@0.7.0
  - @oktis-works/types@0.7.0
  - @oktis-works/database@0.7.0
  - @oktis-works/config@0.6.2
  - @oktis-works/core@0.5.15

## 0.10.0

### Minor Changes

- API keys for API-first clients. A key is exchanged once at
  `POST /api/v1/auth/api-key-login` for an access JWT + refresh token (normal
  Bearer + refresh cycle afterwards with reuse detection); it never authorizes
  requests directly. Adds `api_keys` (SHA-256 hash only, RLS per tenant,
  optional single-use/expiry), `GET/POST /api/v1/api-keys`,
  `DELETE /api/v1/api-keys/:id`, `OkCMSClient.loginWithApiKey`, and an admin
  screen at Settings → API keys. Rate limited per key prefix on top of the
  per-IP login bucket.

### Patch Changes

- Updated dependencies
  - @oktis-works/types@0.6.0
  - @oktis-works/auth@0.6.0
  - @oktis-works/database@0.6.0
  - @oktis-works/config@0.6.1
  - @oktis-works/core@0.5.14

## 0.9.0

### Minor Changes

- 3da0733: fix(rate-limit): 429 em rajada e "logout" falso no admin

  O admin estourava o rate limit carregando o dashboard (~21 requisições por
  página, com N+1 e /auth/me triplicado) e todos os clientes dividiam um único
  balde `platform:unknown` — a chave vinha de X-Forwarded-For forjável ou
  retornava literalmente "unknown". O guarda de sessão trataba qualquer erro
  (inclusive 429) como "usuário deslogado" e redirecionava para /login.

  API:
  - rate limiting por classe: anônimo por IP real (socket, ou XFF apenas
    quando o par é proxy de confiança; `TRUST_PROXY`/`TRUSTED_PROXIES`),
    autenticado por user id da sessão (JWT verificado, sem banco) e
    credenciais com limiter dedicado por IP + e-mail (10 tentativas / 5min);
  - `X-Tenant-ID` e `X-Forwarded-For` deixam de compor a chave (bypass);
  - escritas custam 5x, mídia estática e bootstrap de CSRF são isentos,
    buckets expirados são varridos e há teto de chaves vivas;
  - `RATE_LIMIT_WINDOW_SECONDS` é o nome canônico (`_MS` vira alias legado);
  - cookie `session_expires_at` (não HttpOnly) emitido em login/refresh e
    `/auth/me` devolve `locale` (sessão + idioma em uma chamada);
  - `GET /content?include=author` expande autores em uma query (anti N+1);
  - nginx: X-Real-IP/X-Forwarded-For também em `/storage/` e `/themes/`.

  Admin:
  - `ApiError` tipado e `checkSession()` tri-estado: só um 401 definitivo
    redireciona; 429/5xx/rede viram `unavailable` (sem logout falso);
  - 429 sinalizado na UI com aviso, e leituras repetem uma vez após o
    `Retry-After` curto (nada trava a interface);
  - refresh proativo do access token via cookie `session_expires_at`;
  - lock de refresh entre abas acorda pelo `storage` event (antes: polling
    com TTL de 10s que travava abas órfãs);
  - sessão e idioma resolvidos no SSR (uma chamada server-side; o login
    não gasta nenhuma), CSRF em memória por 60s, proxy injeta o IP real.

  Config/CLI:
  - `RATE_LIMIT_DEFAULTS` em `@oktis-works/config` como fonte única; o wizard
    grava os mesmos defaults que a API lê (antes: wizard escrevia 100/60s e o
    código lia 300/60s com outro nome de variável).

### Patch Changes

- Updated dependencies [3da0733]
  - @oktis-works/config@0.6.0
  - @oktis-works/auth@0.5.6
  - @oktis-works/core@0.5.13
  - @oktis-works/database@0.5.8

## 0.8.2

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.5.7
  - @oktis-works/core@0.5.12

## 0.8.1

### Patch Changes

- Updated dependencies
  - @oktis-works/validation@0.6.0
  - @oktis-works/core@0.5.11
  - @oktis-works/types@0.5.6

## 0.8.0

### Minor Changes

- feat(themes): `GET /api/v1/themes` vira leitura pura; sincronização explícita em `POST /sync`

  `GET /api/v1/themes` disparava `syncFromDirectory()` — uma **escrita** no banco
  a cada listagem (upsert + `updated_at`), colidindo com o contrato de uma
  opação de leitura e fazendo I/O de disco à cada request.

  - `GET /api/v1/themes`: só `themeService.list()` (sem side-effect).
  - `POST /api/v1/themes/sync`: novo, com `requirePermission('create', 'theme')`,
    devolve o estado completo após o upsert.
  - Admin (`ThemeManager`): `loadThemes()` chama `syncThemes()` e degrada para a
    listagem pura se o sync falhar (ex.: usuário sem permissão de criação).

  Compatível com o fluxo existente do admin (abrir a tela Temas continua
  sincronizando), apenas com o side-effect movido para a operação explícita.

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
- feat(themes): isolamento CSS `isolation: "manual"` + tema default já escopado (BUSI-040)

  Formaliza a exceção de isolamento para temas `engine: css`: o manifest pode
  declarar `stylesConfig.isolation: "manual"`, significando que o AUTOR entrega o
  CSS já isolado (o pipeline de build não escopa de novo). `'manual'` é válido
  apenas com `engine: css` — em engines com build (scss/tailwind) é rejeitado na
  validação, pois o build sempre escopa.

  - `theme-sdk`: `ThemeStyleConfig.isolation` aceita `true | 'manual'`.
  - `theme-runtime`: `validateStyleManifest`/`resolveStyleEngine`/`buildThemeStyles`
    entendem `'manual'` (não escopa; `false` continua proibido).
  - tema default: `dist/theme.css` versionado **já escopado** (`[data-theme="default"]`)
    e `theme.json` com `isolation: "manual"` — o site fica isolado sem build.
  - docs EN/pt-BR, THEMES.md e scaffold-docs atualizados.
- Updated dependencies
- Updated dependencies
  - @oktis-works/core@0.5.10

## 0.7.3

### Patch Changes

- Updated dependencies [ce6aef8]
  - @oktis-works/core@0.5.9

## 0.7.2

### Patch Changes

- 2f2919f: - **Plugins no boot**: novo `bootstrapPlugins` — lê do banco os plugins habilitados (ACTIVATED/RUNNING), chama `register(registry)`, descarrega os desabilitados e isola falhas (plugin quebrado não derruba o boot nem dos outros nem do processo). `core.bootstrap()` chama `syncEnabledPlugins` e cobre API, web e worker num ponto só; ativar/desativar pela API sincroniza o processo na hora.
  - **Loader**: descobre o `manifest.json` gerado pelo scaffold (fallback atrás de `package.json` de pacotes npm).
  - **CLI**: comando `okcms prerender`/SSG removido por completo (comando, wizard, parser e docs do scaffold).
  - **Admin**: `AtGlanceWidget` sem versão de app — Storage vira stat próprio; removidos `lib/version.ts` e a chave i18n `dashboard.widgets.version`.
  - **Docs**: auditoria de promessas falsas em todos os `.md` do projeto e nos templates gerados — exemplo de plugin com hooks reais (`content:query`, `after_publish_content_post`), `plugin:manage/theme:manage --disable` descrito como estado local, `update/redeploy` sem assumir blue/green, SSR-only e "sandbox" não anunciado como isolamento de execução.
- Updated dependencies [2f2919f]
  - @oktis-works/core@0.5.8

## 0.7.1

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
  - @oktis-works/core@0.5.7
  - @oktis-works/database@0.5.6

## 0.7.0

### Minor Changes

- Bump to 0.8.0 for monorepo sync with CLI 0.8.0 (DB engine selection + container control).

## 0.6.0

### Minor Changes

- Bump to 0.7.0 for monorepo sync with CLI 0.7.0 (interactive wizard release).

## 0.5.6

### Patch Changes

- Updated dependencies []:
  - @oktis-works/core@0.5.6

## 0.5.5

### Patch Changes

- Updated dependencies []:
  - @oktis-works/config@0.5.5
  - @oktis-works/core@0.5.5
  - @oktis-works/auth@0.5.5
  - @oktis-works/database@0.5.5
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

## 0.2.0

### Patch Changes

- Updated dependencies []:
  - @oktis-works/auth@0.2.0
  - @oktis-works/config@0.2.0
  - @oktis-works/core@0.2.0
  - @oktis-works/database@0.2.0
  - @oktis-works/types@0.2.0

## 0.1.7

### Patch Changes

- Fases A–D do TODO: publisher real nas rotas de conteúdo (publish/unpublish com revisions + eventBus + cache), QueueProducer no core com degradação silenciosa (fila opcional), processamento real de mídia com sharp e build Docker real no worker, renderização real do site público (templates do tema + settings), design-system Solid no @oktis-works/ui (Button/Input/Select/Card/Badge/Modal/Toast/Table/Pagination) consumido pelo admin, fluxo de auth híbrido completo (tokens no body + cookies HttpOnly) e limpeza de legado (rota /me duplicada, stub de validação).
- Updated dependencies []:
  - @oktis-works/core@0.1.14
  - @oktis-works/auth@0.1.14
  - @oktis-works/config@0.1.14
  - @oktis-works/database@0.1.14
  - @oktis-works/types@0.1.14

## 0.1.6

### Patch Changes

- Segurança: tokens em cookies HttpOnly (não localStorage) + CSRF double-submit

  - Login/register/logout movidos para cookies HttpOnly + Secure + SameSite (configurável via AUTH_COOKIE_SAMESITE: strict|lax|none)
  - Cookie CSRF legível pelo JS (httpOnly: false) — double-submit header X-CSRF-Token === cookie
  - CSRF: clientes Bearer (API-first) isentos; sem Origin/Referer (curl/SDK/CI) isento; cross-port via TRUSTED_ORIGINS
  - Auto-refresh de access token via cookie refresh_token em 401
  - GET /auth/me para verificação de sessão (cookie HttpOnly)
  - Middleware auth aceita Bearer OU cookie access_token
  - Hono 4.0.0 → 4.13.12 (API oficial hono/cookie: setCookie/getCookie/deleteCookie)
  - admin: api-client com credentials: include, session guard via /me, zero localStorage
  - Tests: 486 passando; E2E API 33/33; Admin Playwright 16/16
- Updated dependencies []:
  - @oktis-works/config@0.1.13
  - @oktis-works/auth@0.1.13
  - @oktis-works/core@0.1.13
  - @oktis-works/database@0.1.13
  - @oktis-works/types@0.1.13

## 0.1.5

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
  - @oktis-works/auth@0.1.12
  - @oktis-works/core@0.1.12
  - @oktis-works/types@0.1.12
  - @oktis-works/config@0.1.12

## 0.1.4

### Patch Changes

- Log de start do admin com URL correta: `http://` no lugar de `https://` (o `@astrojs/node` calcula o protocolo com `server instanceof https.Server`, que sob Bun responde `true` até para `http.Server`) e sem a linha `network:` com IP interno de WSL. Deps internas publicadas como range `^X.Y.Z` em vez de pin exato — o consumidor resolve a versão atual via `bun update` sem cópias aninhadas stale (ex.: `api` preso em `database@0.1.3`) e dependentes não precisam ser republicados a cada patch.
- Updated dependencies []:
  - @oktis-works/validation@0.1.11
  - @oktis-works/core@0.1.11
  - @oktis-works/types@0.1.11
  - @oktis-works/auth@0.1.11
  - @oktis-works/config@0.1.11
  - @oktis-works/database@0.1.11

## 0.1.3

### Patch Changes

- Scaffold zero-config: `okcms init` agora gera o `package.json` do projeto com os apps do OkCMS (@oktis-works/api, admin, web) já como dependências na versão do CLI e instala tudo automaticamente (bun, com fallback para npm). `okcms update` passa a funcionar de imediato e o `okcms build` degrada com mensagem clara fora de workspaces (os apps vêm pré-compilados do npm).
- Updated dependencies []:
  - @oktis-works/validation@0.1.3
  - @oktis-works/core@0.1.3
  - @oktis-works/types@0.1.3
  - @oktis-works/auth@0.1.3
  - @oktis-works/config@0.1.3
  - @oktis-works/database@0.1.3
