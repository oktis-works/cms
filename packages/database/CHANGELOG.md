# @oktis-works/database

## 1.0.4

### Patch Changes

- Fix nested tenant transactions. `runWithTenantTransaction` now reuses the transaction already stored in the async context instead of calling `.begin()` on the transaction object returned by postgres.js (which has no `begin`), fixing `getConnection().begin is not a function` in the web tenant + web auth middleware chain. It also refuses to switch tenant inside an active tenant transaction so RLS context can never be silently replaced.

## 1.0.3

### Patch Changes

- Updated dependencies
  - @oktis-works/config@3.0.0

## 1.0.2

### Patch Changes

- Remove admin@local fallback user from seedDemoContent; require explicit author
  
  - seed.ts: seedDemoContent no longer creates fallback admin@local user; requires existing user in tenant or explicit authorId option
  - Added authorId option to seedDemoContent signature
  - Updated tests to mock author lookup
  - Prevents automatic creation of dummy admin@local user

## 1.0.1

### Patch Changes

- Republish database package with MySQL/MariaDB removal code.
  
  The previous major bump to 1.0.0 was skipped by npm publish because 1.0.0
  already existed in the registry. This patch bump to 1.0.1 ensures the
  removed translateProviderSql() and MySQL/MariaDB connection pool code is
  actually published to consumers.

## 1.0.0

### Major Changes

- Remove MySQL and MariaDB support. PostgreSQL is now the only supported database provider.
  
  Rationale: MySQL and MariaDB lack native Row Level Security (RLS). The OkCMS security model relies on FORCE ROW LEVEL SECURITY policies enforced by the database. Without RLS as a backstop, tenant isolation depended solely on application-side WHERE filters, creating a cross-tenant data leak risk on any missed filter.
  
  Deletes:
  - migrations/mysql/ and migrations/mariadb/ (31 migration files each)
  - packages/database/src/schema/schema.mysql.sql and schema.mariadb.sql
  - translateProviderSql() and all MySQL/MariaDB connection pool logic
  - mysql2 and mariadb dependencies
  - CI services and acceptance matrix for MySQL/MariaDB
  
  Simplifies:
  - DatabaseDriver type reduced to 'postgres' only
  - Single schema snapshot (schema.sql)
  - Single migration set (migrations/ root only)
  - CI matrix reduced to PostgreSQL only
  
  Updates:
  - packages/database/src/connection.ts: removed translateProviderSql(), mysqlConnection(), mysqlError()
  - packages/config/src/index.ts: DatabaseDriver is now 'postgres' only
  - packages/cli/src/database-config.ts: parseDatabaseConfig() supports postgres:// only
  - packages/cli/src/dev.ts: waitForDatabaseReady() uses pg_isready only
  - packages/cli/src/assets.ts: removed MySQL/MariaDB compose blocks
  - packages/cli/src/scaffold.ts: removed provider option (postgres only)
  - packages/cli/src/commands.ts: removed --db-engine mysql/mariadb choices
  - packages/cli/src/wizard-env.ts: removed MySQL/MariaDB from engine select
  - packages/cli/src/env-schema.ts: DB_ENGINE options reduced to postgres
  - packages/cli/src/db-dump.ts: removed mysqldump/mariadb-dump support
  - packages/cli/src/doctor.ts: simplified engine validation
  - packages/cli/src/bluegreen.ts: simplified provider validation
  - packages/cli/src/scaffold-docs.ts: removed MySQL/MariaDB from generated docs
  - AGENTS.md: removed MySQL/MariaDB from Database Provider Abstraction Rules
  - README.md, README.pt-BR.md, docs/provider-matrix.md, docs/provider-matrix.pt-BR.md
  - docs/operator-guide.md, docs/operator-guide.pt-BR.md
  - packages/database/README.md, packages/config/README.md

### Patch Changes

- Updated dependencies
  - @oktis-works/config@2.0.0

## 0.16.14

### Patch Changes

- Add migration V032__core__user_tenant_id.sql: add tenant_id column to users table (FK to tenants), backfill existing users to tenant 'default', add idx_users_email_tenant index. Update schema.sql users table definition with tenant_id column.

## 0.16.12

### Patch Changes

- Finalize the provider-compatible settings bootstrap path by repairing `visibility` before tenant-data migrations run on MySQL and MariaDB.

## 0.16.11

### Patch Changes

- Fix fresh and existing database initialization across PostgreSQL, MySQL, and MariaDB by including settings visibility and content GMT timestamps in the canonical baselines. Repair visibility during bootstrap and make the settings contract migration idempotent when the baseline already contains that column.

## 0.16.10

### Patch Changes

- fix(release): apply gap corrections for v1.0.4 — remove duplicate test files (`.js` in favor of `.ts`), remove duplicate API route files (`index.js` in favor of `index.ts`), consolidate Vitest config to `vitest.config.ts`, migrate ESLint to Oxlint, remove tag-based publish trigger (publish only via PR merge to main), and align AGENTS.md with the PR-driven release flow.
- Updated dependencies
  - @oktis-works/types@1.0.3
  - @oktis-works/config@1.0.2

## 0.16.9

### Patch Changes

- Fix tenant context propagation, typed settings visibility, theme manifest reconciliation, preview security, timezone-aware rendering, and SEO/feed output across the API, Admin, core, database, theme SDK, types, and web packages.
- Updated dependencies
  - @oktis-works/types@1.0.2

## 0.16.8

### Patch Changes

- fix: harden tenant settings, provider-neutral public rendering, theme hydration, and release configuration workflows

## 0.16.7

### Patch Changes

- chore: v1.0.1 patch release

  - Add island hydration support to default theme (entry-client.tsx)
  - Theme default now fully supports hydration: 'islands' with client entry
  - No breaking changes, patch version bump for all packages
- Updated dependencies
  - @oktis-works/config@1.0.1
  - @oktis-works/types@1.0.1

## 0.16.6

### Patch Changes

- Updated dependencies
  - @oktis-works/config@1.0.0
  - @oktis-works/types@1.0.0

## 0.16.5

### Patch Changes

- Complete the tenant-scoped theme system correction, including secure preview, validated inheritance, atomic compiled artifacts, provider compatibility, and public rendering hardening.
- Updated dependencies
  - @oktis-works/config@0.7.4
  - @oktis-works/types@0.11.2

## 0.16.4

### Patch Changes

- Release v0.42.2: fix publish workflow tag checkout, add theme-builder README with sourcemap docs, fix CI trigger-publish to use actual tag ref
- Updated dependencies
  - @oktis-works/config@0.7.3
  - @oktis-works/types@0.11.1

## 0.16.3

### Patch Changes

- Updated dependencies
  - @oktis-works/types@0.11.0
  - @oktis-works/config@0.7.2

## 0.16.2

### Patch Changes

- 8ee30e4: Fix MariaDB 11.x compatibility by upgrading the `mariadb` driver from `^3.4.2` to `^3.6.0`.
- Updated dependencies [f2d3d8d]
  - @oktis-works/config@0.7.1

## 0.16.1

### Patch Changes

- Security remediation follow-up fixes:

  - database: confirm `ON DUPLICATE KEY UPDATE` upserts on MySQL/MariaDB by re-selecting the affected row and returning real affected counts.
  - plugin-runtime: export `validateManifestV2` so the web renderer can validate parent theme manifests.
  - worker: upgrade sharp to `^0.35.5` (libvips/libheif/librsvg CVEs) and handle sharp >= 0.35 reporting AVIF inputs as `heif` (guarded by `mediaType`).
  - ui: bump solid-js to 1.9.18 (seroval deserialization CVEs).
- Updated dependencies
  - @oktis-works/config@0.7.0

## 0.16.0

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

## 0.15.5

### Patch Changes

- Fix check-provider-matrix.mjs expected migration count from 26 to 27 (V026 and V027 added for MySQL/MariaDB).

## 0.15.4

### Patch Changes

- Fix audit contract check: update expected mysql/mariadb migration file count from 26 to 27 (V026 and V027 added).

## 0.15.3

### Patch Changes

- Fix MySQL/MariaDB migration compatibility:
  - Remove IF NOT EXISTS from ADD COLUMN in migration SQL (PostgreSQL-only syntax)
  - Convert TEXT to VARCHAR(2048) for url_redirects source_path/target_path
  - Add prefix length (255) to index on source_path to stay under 3072 byte limit
  - Handle DROP CONSTRAINT IF EXISTS (not supported in MySQL)
  - Mark V026 and V027 as no-op for MySQL/MariaDB (schema already includes changes)
  - Update provider acceptance test baseline to V027

## 0.15.2

### Patch Changes

- Fix MySQL index on TEXT column by changing source_path/target_path from TEXT to VARCHAR(2048) in PostgreSQL source, so generated MySQL/MariaDB schemas use VARCHAR which supports indexing without prefix length.

## 0.15.1

### Patch Changes

- Fix MySQL/MariaDB schema compatibility by removing IF NOT EXISTS from ADD COLUMN statements (PostgreSQL-only syntax). The generate-provider-schemas.mjs script now correctly converts all ADD COLUMN IF NOT EXISTS to ADD COLUMN for MySQL/MariaDB.

## 0.15.0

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
  - @oktis-works/types@0.10.0

## 0.14.8

### Patch Changes

- Fix migration runner: sync schema_version against both this-run and ledger applied migrations

  The migration runner only considered migrations already in the ledger
  (appliedVersions, read before applying migrations) when advancing
  schema_bootstrap.schema_version. Migrations applied in the current run
  (result.applied) were not counted, so after applying V019→V026 the baseline
  stayed at V018 and the same migrations were re-applied on the next run.

  Now the runner syncs schema_version against both result.applied (this run)
  and appliedVersions (prior ledger state), so the baseline always advances
  to the highest core_schema version actually applied.

## 0.14.7

### Patch Changes

- Fix migration runner: always sync schema_bootstrap.schema_version against applied ledger

  The migration runner only updated `schema_bootstrap.schema_version` when migrations
  were applied in the current run (`result.applied.length > 0`). If a `core_schema`
  migration was applied in a previous run but the baseline bump was missed (e.g. empty
  tenant context), the schema_version stayed behind. On the next run, `baselineVersion`
  was still the old value, so the same migration was applied again.

  Now the runner syncs `schema_version` against ALL applied `core_schema` migrations in
  the ledger (not just this run's), so a previously-applied migration correctly advances
  the baseline and prevents re-application. The `content_types_source_admin` migration
  (V026) SQL is idempotent (`DROP CONSTRAINT IF EXISTS` + `ADD CONSTRAINT`), so re-running
  it is harmless, but the baseline sync prevents unnecessary re-execution.

## 0.14.6

### Patch Changes

- Fix postgres upgrade acceptance script version expectation to V026

  The `postgres-upgrade-acceptance.mjs` script expected `schema_version = 'V025'` but the new migration `V026__core__content_types_source_admin.sql` advances the schema to V026. Updated the acceptance script to expect V026 so CI passes.

## 0.14.5

### Patch Changes

- Fix content_types source CHECK constraint to accept 'ADMIN'

  The `content_types` table CHECK constraint only accepted `'CORE'` and `'PLUGIN'`,
  but the API creates admin-defined content types with `source = 'ADMIN'`, causing
  `new row for relation "content_types" violates check constraint "content_types_source_check"`.

  - Updated `schema.sql`, `schema.mysql.sql`, `schema.mariadb.sql` to include `'ADMIN'` in the CHECK constraint
  - Added migration `V026__core__content_types_source_admin.sql` to drop and recreate the constraint on existing databases

## 0.14.4

### Patch Changes

- Fix PostgreSQL upgrade acceptance hang and three related bugs

  - **connection.ts**: `postgresConnection` now passes `max: config.maxConnections ?? 10`
    instead of `max: undefined` to postgres.js. When `maxConnections` is not set,
    postgres.js treated `max: undefined` as a single-connection pool, causing
    `reserve()` to deadlock against `assertSupportedServerVersion()` (which uses the
    same pool) — the process would hang indefinitely with no Postgres activity.

  - **connection.ts**: `wrapReservedConnection` adds a `.begin()` shim to the object
    returned by `pool.reserve()`. The postgres.js reserved connection does not expose
    `.begin()`, but the migration runner calls `sql.begin()` on the connection it
    receives (including the reserved one used for the session-level advisory lock).
    The shim implements `BEGIN` / `COMMIT` / `ROLLBACK` on the same session.

  - **preflight.ts**: The regex that extracts affected table names from migration SQL
    (`/\b(?:UPDATE|DELETE\s+FROM)\s+([a-z_][a-z0-9_]*)/gi`) matched `DO UPDATE SET`
    inside `ON CONFLICT ... DO UPDATE SET`, capturing `set` as a table name. The
    runner then executed `SELECT COUNT(*) FROM set`, which Postgres rejects with
    `relation "set" does not exist`. Fixed by filtering out matches where the
    captured name is `set`.

  - **runner.ts**: After applying `core_schema` migrations, `schema_bootstrap.schema_version`
    is now advanced to the highest applied core version. Previously, a database
    starting at V018 would reach V025 via migrations but still report V018 in
    `schema_bootstrap`, causing the acceptance script assertion to fail.

  - **postgres-upgrade-acceptance.mjs**: Moved `closeConnection()` into the `finally`
    block so it always runs (including on assertion failure), and removed the
    non-existent `status` column from the `UPDATE schema_bootstrap` statement.

## 0.14.3

### Patch Changes

- Complete the provider-aware migration lifecycle, CLI database workflows, generated MySQL and MariaDB assets, audit safeguards, and GPL-2.0-or-later licensing metadata.
- Updated dependencies
  - @oktis-works/config@0.6.5
  - @oktis-works/types@0.9.4

## 0.14.2

### Patch Changes

- Unify standard and custom content fields across definitions, persistence, editing, validation, and theme delivery.
- @oktis-works/types@0.9.3

## 0.14.1

### Patch Changes

- Fix theme lifecycle, preview, rendering, security, tenant scoping, configuration validation, SDK contracts, pagination, and runtime inheritance behavior.
- Updated dependencies
  - @oktis-works/types@0.9.1

## 0.14.0

### Minor Changes

- ### Fixes

  - **seedDemoContent**: Updated `makeBody()` to include `content` key (mirroring `html`) so classic editor reads content back; fixed body insertion to use `JSON.stringify(body)` with `$5::jsonb` cast (correctly parses to jsonb object, avoiding double-encoding)
  - **seedCoreData**: Added `seedDefaultFieldGroups()` call in CLI's `prepareDb` so fresh installs get core-fields-post and core-fields-page groups (title, slug, content, excerpt, featured_image, seo_title, seo_description, status, author) without requiring migrations directory
  - **Exports**: Exported `seedDefaultFieldGroups` from package entry point

  ### Related

  - Fresh `bunx @oktis-works/cms init` projects now have field groups populated → custom fields section appears in admin
  - Demo content body no longer double-encoded in fresh installs

## 0.13.1

### Patch Changes

- Fix seeded menus landing with swapped name/slug

  The demo seed's menu INSERT declared the columns as `(name, slug)` but bound
  the parameters in `(slug, name)` order, so every seeded menu landed with
  `slug='Main Menu'`/`'Footer'` and `name='header'`/`'footer'`. The theme's
  `menus.header` lookup found nothing and the header/footer navigation
  rendered without any links.

  - The INSERT now binds `name` → name column and `slug` → slug column.
  - The seed cleanup also deletes the broken legacy rows (swapped slug/name),
    so re-running the seed repairs existing projects.

  Regression test asserts the INSERT binding and the extended cleanup.

## 0.13.0

### Minor Changes

- English demo seed aligned with the redesigned default theme

  All seeded demo content is now English-only (repo language standard):
  settings (siteTitle "My Site", description, `language: en`, `timezone: UTC`),
  pages (Home, About, Blog), posts (My First Blog Post, Getting Started with
  OkCMS), menus (Main Menu, Footer) and role display names.

  - The seeded homepage body now uses the redesigned theme's section classes
    (hero with CTAs, about preview, contact) and no longer includes a static
    "latest posts" placeholder — the front-page template renders real posts.
  - The idempotency cleanup now also deletes the legacy Portuguese slugs
    (`sobre`, `primeiro-post`, `segundo-post`), so re-seeding a pre-i18n
    project leaves no orphaned demo rows.
  - Reading settings seed uses `timezone_string: UTC` / `gmt_offset: 0`.

## 0.12.1

### Patch Changes

- Fix double-encoded demo content bodies and repair existing rows

  The demo seed inserted `content.body` with `to_jsonb($5::text)` after
  `JSON.stringify`, which stores the document as a jsonb STRING (the JSON text
  becomes the string value) instead of a jsonb object. The site renderer then
  received the raw JSON text and rendered pages with an empty body.

  - Seed upserts (pages and posts) now use the `$5::jsonb` cast, which parses
    the serialized document into a real jsonb object.
  - New migration `V021__core__fix_double_encoded_content_body` converts
    existing double-encoded rows in place. Safe and idempotent: only string
    bodies whose inner text parses as a JSON object/array are converted.

## 0.12.0

### Minor Changes

- Fix demo content seed issues and add theme activation

  - Added unique constraint for menus (tenant_id, slug) - V020 migration
  - Fixed demo content seed to use CTE-based upserts instead of ON CONFLICT to avoid constraint caching issues with connection pooling
  - Fixed pages, posts, menus, and settings inserts to use CTE-based upserts (WITH upsert AS UPDATE ... INSERT ... WHERE NOT EXISTS)
  - Fixed tenant_users role lookup to accept global roles (tenant_id IS NULL)
  - Fixed user creation ON CONFLICT to properly handle existing users
  - Added unique constraint for content (tenant_id, type, slug) - V019 migration with safe DO block
  - Fixed seed: CTE-based upserts for all entities (content, menus, settings)
  - Fixed tenant_users role lookup to accept global roles (tenant_id IS NULL)
  - Fixed user creation ON CONFLICT to properly handle existing users

## 0.11.0

### Minor Changes

- 641e556: Fix demo content seed issues

  - Add unique constraint for menus (tenant_id, slug) - V020 migration
  - Fix demo content seed to use CTE-based upserts instead of ON CONFLICT to avoid constraint caching issues with connection pooling
  - Fix pages, posts, menus, and settings inserts to use CTE-based upserts (WITH upsert AS UPDATE ... INSERT ... WHERE NOT EXISTS)
  - Fix menus table unique constraint (V020) for ON CONFLICT (tenant_id, slug)
  - Fix content seed to use CTE-based upsert (WITH upsert AS UPDATE ... INSERT ... WHERE NOT EXISTS) to avoid constraint caching issues with connection pooling
  - Fix tenant_users role lookup to accept global roles (tenant_id IS NULL)
  - Fix user creation ON CONFLICT to properly handle existing users

## 0.10.2

### Patch Changes

- 7df7caa: Fix demo content seed issues

  - Add unique constraint for content (tenant_id, type, slug) - V019 migration
  - Fix seed demo content ON CONFLICT for users email and tenant_users
  - Fix seed demo content ON CONFLICT for content (tenant_id, type, slug)
  - Fix menus seed ON CONFLICT
  - Fix reading settings ON CONFLICT

## 0.10.1

### Patch Changes

- Fix unique constraint for content slug (tenant_id, type, slug)

  Required for demo content seed to work with ON CONFLICT specification.
  The schema now has a unique index on (tenant_id, type, slug) which allows the seed to work properly.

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

## 0.8.0

### Minor Changes

- WordPress-parity medium phase (items 6–12): comments system (comments + comment_meta with RLS), mails outbox (mails with RLS), webhook hardening (webhook_secrets + webhook_dead_letters) and lazy field types (field_type_extensions.lazy).

### Patch Changes

- Updated dependencies [12d1963]
  - @oktis-works/types@0.9.0
  - @oktis-works/config@0.6.4

## 0.7.1

### Patch Changes

- Updated dependencies
  - @oktis-works/types@0.8.0
  - @oktis-works/config@0.6.3

## 0.7.0

### Minor Changes

- Fix version bump: release 0.15.0 instead of reusing 0.14.0 tag.

### Patch Changes

- Updated dependencies
  - @oktis-works/types@0.7.0
  - @oktis-works/config@0.6.2

## 0.6.0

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
  - @oktis-works/config@0.6.1

## 0.5.8

### Patch Changes

- Updated dependencies [3da0733]
  - @oktis-works/config@0.6.0

## 0.5.7

### Patch Changes

- Corrige o schema bootstrap defasado em relação ao sistema de plugins por tenant.

  O `schema.sql` e o `rls/index.ts` publicados em `0.5.6` não continham a tabela
  `plugin_tenants` (nem a policy RLS correspondente nem os status `MISSING` /
  `LOAD_FAILED` em `plugins`), enquanto `@oktis-works/core@>=0.5.10` já consultava
  `plugin_tenants` em `plugin/service.ts` e no bootstrap do plugin-runtime — em
  instalações novas isso quebrava o admin com
  `PostgresError: relation "plugin_tenants" does not exist` até que a migration
  `V011__core__plugin_tenants.sql` fosse aplicada.

  Com este patch o schema inicial passa a criar `plugin_tenants` (com índices,
  `UNIQUE (plugin_id, tenant_id)`, FKs e RLS `tenant_isolation_plugin_tenants`)
  e a habilitar `FORCE ROW LEVEL SECURITY` em `plugins` e `themes`, alinhando o
  bootstrap ao schema gerido pelas migrations.

## 0.5.6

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

## 0.5.5

### Patch Changes

- Updated dependencies []:
  - @oktis-works/config@0.5.5
  - @oktis-works/types@0.5.5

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
  - @oktis-works/types@0.2.0

## 0.1.14

### Patch Changes

- Updated dependencies []:
  - @oktis-works/config@0.1.14
  - @oktis-works/types@0.1.14

## 0.1.13

### Patch Changes

- Updated dependencies []:
  - @oktis-works/config@0.1.13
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
  - @oktis-works/types@0.1.12
  - @oktis-works/config@0.1.12

## 0.1.11

### Patch Changes

- Updated dependencies []:
  - @oktis-works/types@0.1.11
  - @oktis-works/config@0.1.11

## 0.1.10

### Patch Changes

- Tenant context usa set_config parametrizado no setTenantContext e no migration runner (`SET x = $1` não existe no Postgres — syntax error 42601 quebrava login e X-Tenant-ID); ui atualiza solid-js para 1.9.15 (cópia única com o admin em Astro 7).
- Updated dependencies []:
  - @oktis-works/config@0.1.10
  - @oktis-works/types@0.1.10

## 0.1.9

### Patch Changes

- Corrige `okcms db:migrate` em banco fresco (erro `relation "migrations" does not exist`):

  - `ensureCoreSchema` (novo em `@oktis-works/database`): aplica o schema core **uma única vez**, detectado via `to_regclass` — o schema tem `CREATE POLICY` (não idempotente) e a tabela `migrations` tem FK para `tenants`, ou seja, num banco novo nada existia;
  - `resolveTenantId` (novo): traduz o `--tenant` (slug) para o UUID real de `tenants.slug`, criando o tenant `default` na primeira vez — antes o runner recebia a string `"default"` e quebraria com `invalid input syntax for type uuid`;
  - CLI: novo `prepareDb` (init + schema + tenant) nos comandos `db:migrate`, `db:rollback` e `db:status`;
  - NOTICEs 42701 do Postgres (colunas redundantes do próprio schema) suprimidos no bootstrap via `client_min_messages = warning`;
  - testes: `bootstrap.test.ts` com 7 cenários de banco fresco — 411 no total.
- Updated dependencies []:
  - @oktis-works/types@0.1.9
  - @oktis-works/config@0.1.9

## 0.1.8

### Patch Changes

- Updated dependencies []:
  - @oktis-works/types@0.1.8
  - @oktis-works/config@0.1.8

## 0.1.7

### Patch Changes

- Updated dependencies []:
  - @oktis-works/types@0.1.7
  - @oktis-works/config@0.1.7

## 0.1.6

### Patch Changes

- Updated dependencies []:
  - @oktis-works/types@0.1.6
  - @oktis-works/config@0.1.6

## 0.1.5

### Patch Changes

- Updated dependencies []:
  - @oktis-works/types@0.1.5
  - @oktis-works/config@0.1.5

## 0.1.4

### Patch Changes

- Updated dependencies []:
  - @oktis-works/config@0.1.4
  - @oktis-works/types@0.1.4

## 0.1.3

### Patch Changes

- Updated dependencies []:
  - @oktis-works/types@0.1.3
  - @oktis-works/config@0.1.3
