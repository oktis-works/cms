# Agent Instructions & Project Rules

This document defines strict operational rules and workflows that the AI Agent must execute during development, commit, and deployment phases.

## 1. Commit Message Standard
* **Language:** Every commit message must be written in English.
* **Format:** Use the full Conventional Commits specification. This includes types such as `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`, etc.
* **CMS_VERSION check before commit:** Before every commit, verify that `CMS_VERSION` is in sync across the three anchors (root `CMS_VERSION` file, `packages/cms/src/sdk/validation/compatibility.ts`, and README.md title). Run `bun run sync-version --write` if the root `package.json` version was changed. Never commit without confirming `bun run sync-version` (validate mode) passes.
* **Published `CMS_VERSION` check (npm):** the three anchors only fix the source tree. The constant reaches consumers through the published `@oktis-works/cms` package, so a product bump is only complete when that package is republished with the new value. Before the release PR is merged, a `@oktis-works/cms` changeset must have been consumed; after the publish workflow runs, verify `npm view @oktis-works/cms version` and that the tarball's `dist/sdk/validation/compatibility.js` exports `CMS_VERSION` equal to the product version. A published anchor lagging behind the product version is a release blocker.

## 2. Versioning Model (memorize this — the release gate validates it)
* **Product version anchor:** the `version` in the ROOT `package.json` (private workspace `okcms`, never published). It carries product semantics and is the ONLY source of truth for releases.
* **`CMS_VERSION` is DERIVED, never edited by hand:** it lives in three places — the root `CMS_VERSION` file, the `CMS_VERSION` constant in `packages/cms/src/sdk/validation/compatibility.ts`, and the **README.md title** (`# OkCMS vX.Y.Z`). Sync all three from the anchor with `bun run sync-version --write`.
* **README.md title rule:** The title **MUST** always match the product version in root `package.json`. It is `# OkCMS v{version}` (e.g. `# OkCMS v3.0.0`), never `# OkCMS v2` or any other hardcoded string. If you bump `version` in `package.json`, you **MUST** run `bun run sync-version --write` before committing.
* **No manual README title edits:** Never edit the `# OkCMS v...` line by hand. Always use `bun run sync-version --write` so all three anchors stay identical.
* **Individual package versions are independent:** managed by Changesets (`.changeset/*.md`), consumed with `bun run version-packages` (which also runs `sync-version --write` at the end).
* **`@oktis-works/cms` is the carrier of `CMS_VERSION`:** every product bump changes that constant, so it requires a `major` changeset for `@oktis-works/cms` **consumed before the merge**. `sync-version` rewrites only the source; the publish workflow is idempotent and skips versions already in the registry, so publishing the same package version again will **never** carry the new constant. Never edit the version on npm, and never republish an existing version.
* **Release blocker — lagging published anchor:** if the product is `X.Y.Z` and the published `@oktis-works/cms` still exports another value, the release is broken for npm consumers. Fix it by bumping and publishing `@oktis-works/cms` in the same release — never by lowering the product version to match the published package.
* **`CMS_VERSION` must never be used as a package version:** the root `okcms` product version and the `@oktis-works/cms` package version are independent numbers. A mismatch between them is expected; what must never diverge is the `CMS_VERSION` constant and the product version.
* **Check the carrier bump on every release, without exception:** before preparing any release, compare `npm view @oktis-works/cms version` with `packages/cms/package.json`. Whenever the product version changes, the package version must already be ahead of npm; if it is not — even for a documentation-only or diagram-only release — add and consume the `@oktis-works/cms` major changeset. Future agents (including those without this conversation's context) must repeat this check every time.
* **`@oktis-works/validation` is a compatibility shim:** published in 3.0.0, deprecated in 3.0.1, removed in 3.1.0. It re-exports `@oktis-works/cms/sdk/validation` and declares `@oktis-works/cms` as a peer dependency. It does not embed a second `CMS_VERSION`. Its version stays frozen after 3.0.0.
* **`create-okcms` package is NOT scoped:** The `create-okcms` package in `packages/create-okcms/` must remain WITHOUT the `@oktis-works/` scope. It must be published as `create-okcms` on npm, not `@oktis-works/create-okcms`. Do NOT add the `@oktis-works/` scope to this package. The test `packages/cms/src/cli/scaffold.test.ts` must allow packages without the `@oktis-works/` scope.

## 2.7 — Version conflict validation before release (npm registry check)

Before creating any changeset or running `bun run version-packages`, verify that **every package version being bumped does not already exist in the npm registry**. The npm publish workflow is idempotent and **skips versions already published**, meaning code changes will silently fail to reach consumers.

**Mandatory check before every release:**

```bash
# For each package being changed, compare local version vs npm latest:
npm view <package-name> version
```

**Rules:**
* If local version === npm latest version → **DO NOT publish**. Bump to the next patch/minor version and create a new changeset.
* If local version > npm latest version → Safe to publish.
* If local version < npm latest version → Something is wrong; investigate before proceeding.
* Never reuse a published version. If CI failed on a previous attempt, increment to the next available version.

**Example incident:** `@oktis-works/database` local version was `1.0.0`, npm already had `1.0.0` published. The publish skipped `1.0.0` silently, and consumers never received the code fix. A patch bump to `1.0.1` was required to actually publish the changes.

**This check applies to ALL packages being bumped**, which from 3.0.0 through 3.0.x are 3 packages (`@oktis-works/cms`, `create-okcms`, validation shim) and 2 from 3.1.0 (`@oktis-works/cms`, `create-okcms`). Retired packages are excluded from bumps.

## 2.8 — Scaffolded `create-okcms` range (binary ownership — never anchor on the product)

The `okcms` binary of a scaffolded project comes from the **unscoped** `create-okcms`
wrapper (`bin: { "okcms": ..., "create-okcms": ... }` in
`packages/create-okcms/package.json`). `@oktis-works/cms` publishes **no `bin`**, so it can
never provide the command on its own.

* **`create-okcms` is versioned independently from the product.** It sits on the `1.x` line
  while `@oktis-works/cms` and the root product sit on `3.x`. Its version is NOT `CMS_VERSION`
  and must never be derived from it.
* **The devDependency range written by `okcms init` must be anchored on the wrapper's own
  published version**, resolved per package by `resolveAppRanges()` in
  `packages/cms/src/cli/scaffold.ts` (`getLatestVersion('create-okcms')`, offline fallback
  `APP_VERSIONS['create-okcms']`, generated from `packages/create-okcms/package.json` by
  `packages/cms/scripts/generate-versions.mjs`). Never use `appRanges['@oktis-works/cms']`
  or `appRangeFor(<product version>)` for this entry.
* **Incident (v2.0.6):** the scaffold wrote `"create-okcms": ">=2.0.0 <3.0.0"`. No such
  version exists on npm, so `bun install` aborted with `ETARGET`/`404`,
  `node_modules/.bin/okcms` was never linked, and every scaffolded project failed with
  `okcms: command not found` (e.g. `bun run menu`). Releases `2.0.5` and `2.0.6` shipped
  without fixing it.
* **Mandatory check on every release that touches the scaffold:** run
  `npm view create-okcms version` and confirm the scaffold range satisfies it
  (`appRangeFor('1.0.7')` → `>=1.0.0 <2.0.0`). The regression test in
  `packages/cms/src/cli/scaffold.test.ts` (the `create-okcms` devDependency assertion) must stay
  green — it asserts the wrapper range comes from the wrapper anchor and differs from the
  product range.
* **Single bin owner:** do not add an `okcms` bin to `@oktis-works/cms`; two packages claiming
  the same bin name collide during install. Keep `create-okcms` as the only owner.
* **Repairing an existing broken project:** `bun add -D create-okcms` (resolves the current
  `1.x` with the `okcms` bin) — `okcms init` never rewrites an existing `package.json`.

## 2.9 — Scaffolded project: plugin admin bundles and CI range validation

* **There is no project-root `vite.config.ts`.** An earlier version of this document claimed
  `okcms init` wrote one with a `@/plugins` alias. It never did, and it could not work: the
  Admin is published pre-built, so a Vite alias defined in the operator's project cannot
  affect a bundle compiled months earlier.
* **Plugin admin components load from a runtime bundle.** `okcms plugin:build [--name <plugin>]`
  bundles `plugins/<name>/admin/components/*` into `plugins/<name>/dist/admin/index.js` — a
  self-contained ESM module that exports every component by file basename and imports nothing
  external (a leftover bare import fails the build). The API serves it at
  `GET /api/v1/plugins/:name/admin-bundle` (public, read-only, restricted to `dist/admin`), and
  `apps/admin/src/ext/slots.tsx` imports that URL using the runtime API base published in
  `<meta name="okcms-api-url">`. The `@/plugins/*` Vite alias in `packages/cms/src/admin/vite.config.ts`
  remains only as the monorepo development path.
* **Plugins that need a dependency the Admin already ships** (mermaid, for instance) do not
  need their own install: the builder falls back to the Admin installation when the bundler
  cannot resolve a bare specifier from the plugin directory.
* **CI range validation gate:** `scripts/validate-app-ranges.mjs <project-dir>` checks that
  every `@oktis-works/*` and `create-okcms` dependency range in the project's `package.json`
  satisfies the version published on npm. Run in CI on scaffolded projects to catch ETARGET
  regressions (e.g. the v2.0.6 `create-okcms >=2.0.0 <3.0.0` incident). Does NOT block local
  `okcms init`.

## 2.10 — JWT_KEYS validation (deploy gate + boot warning)

* **API boot (packages/cms/src/server/main.ts):** At startup, validates `JWT_KEYS` is a parseable RS256
  key set via `@oktis-works/config` `isJwtKeysConfigured()`. In production (`NODE_ENV=production`)
  the API exits with FATAL if invalid; in development it logs a warning and continues.
* **okcms deploy gate (packages/cms/src/cli/deploy.ts):** Before any deploy target (blue/green,
  simple, pm2), checks `.env` exists and `JWT_KEYS` is valid. Refuses to deploy if missing
  or invalid. Operator must generate keys with `okcms dev` or set manually.
* **okcms doctor (packages/cms/src/cli/doctor.ts):** Added `jwt-keys` check — validates
  `JWT_KEYS` parses as RS256, required.

## 2.11 — Product version history comes from the CHANGELOG — mandatory

* **The current product version is the root `package.json` version** (private `okcms`), mirrored
  to `CMS_VERSION` and the README title. There is no separate release-registry file.
* **History lives in `packages/cms/CHANGELOG.md`.** The CLI is versioned by Changesets like every
  other package, so its version does **not** equal the product version — product `3.0.0` with
  CLI `2.2.11` is expected and correct. What must stay aligned is `CMS_VERSION`,
  not the CLI version. Read the top of `packages/cms/CHANGELOG.md` before choosing the next
  **product** version, and the root `package.json` before choosing the next **package** version.
  Never reuse a version that already has an entry — even if that release was aborted.
* **The changelog entry IS the release record:** `bun run version-packages` turns the changeset
  body into the `## X.Y.Z` section. Do not maintain a parallel table of versions; if a release
  needs context (packages shipped, incident, rollback), put it in the changeset body so it lands
  in the changelog.
* **npm cannot answer this:** `npm view <package>@<version>` only checks package versions
  (`@oktis-works/cms`, `@oktis-works/validation`, ...), which are independent from the product
  version — a 404 does not prove the product version is free.
* **Verification:** `packages/cms/CHANGELOG.md` must contain a `## <root package.json version>`
  heading before pushing the release branch. `check-changelog-and-changeset` enforces the
  per-package entry; the product-history check is the agent's responsibility.

## 3. GitHub & CI/CD Pipeline Workflow
Before preparing or recommending a push to GitHub, evaluate if the updates trigger the CI/CD and Publish workflows.

### CI triggers (`.github/workflows/ci.yml`)
* `pull_request` to `main` / `develop` / `release/**`.
* **NO CI on push to `main` / `develop`** — only PRs trigger CI.
* Jobs `test`, `typecheck` (build all packages + `tsc --noEmit`), `lint` run in parallel.
* **No tag-based trigger:** publishing is triggered exclusively by merging a PR to `main`. The merge produces a `push` on `main`, which is the event `publish.yml` listens to.

### Publish chain (`.github/workflows/publish.yml`)
`merge PR to main → push on main → publish.yml`:

`publish.yml` runs on `push` to `main` (plus `workflow_dispatch` for manual recovery). The old chain `publish-on-merge.yml` → `repository_dispatch` was removed: the `pull_request: closed` event it depended on was not delivered for merged PRs, so releases were silently dropped. No PAT is involved — `push` needs only `GITHUB_TOKEN`, and it is never suppressed the way events created with `GITHUB_TOKEN` are.

1. Checkout the `main` branch (merge ref)
2. `prepare-publish.mjs --tag` — rewrites `workspace:*` → `^version` (npm doesn't understand workspace protocol)
3. `bun install --frozen-lockfile` + `bun run build`
4. `npm publish --provenance` (OIDC Trusted Publishing — no NPM token) for every non-private package in `. + packages/cms + packages/create-okcms + packages/validation`, idempotent (skips versions already in registry)
5. Final verification: expected version vs `npm view` latest for each package

Merge of a PR to `main` triggers publish automatically — **no manual tag needed**; just merge a PR to `main` with the bumped version. The test gate remains the PR CI (`pull_request`), which branch protection requires before merge.

**Rules:**
* Never reuse an already-published version (CI failed). Bump to the next version (patch/minor).
* For publish via `main`, ensure the version in root `package.json` is correct before merge (the changeset and `version-packages` handle this).
* No tag trigger (`push: tags: ['v*']`) in CI; publish is 100% automated via PR + merge to `main`.

### Release via Branch + Pull Request (main flow)

This is the standard release flow:

1. Create a release branch from `main`: `git checkout -b release/vX.Y.Z`
2. Implement changes, create changesets in `.changeset/*.md`, bump version in root `package.json` and run `bun run sync-version --write`.
3. Commit with conventional message (e.g. `chore(release): vX.Y.Z`) and push: `git push origin release/vX.Y.Z`.
4. Workflow `.github/workflows/create-release-pr.yml` automatically opens a PR from release branch to `main`. CI runs on PR (test, typecheck, lint).
5. After review and approval, merge PR to `main`.
6. Publish triggers automatically on merge to `main`: the merge creates a `push` on `main` and `publish.yml` reacts (npm publish). **No manual tag needed.**

**Rules:**
* CI triggers on `pull_request` to `main`, `develop`, `release/**` (see `.github/workflows/ci.yml`).
* PR is created automatically by `create-release-pr.yml` on push to any `release/**` branch.
* Version in root `package.json` must be correct before merge (changeset and `version-packages` handle this).
* Never reuse an already-published version (CI failed). Bump to the next version (patch/minor).

### Release checklist (execute in this exact order)
1. Ensure a changeset exists for every changed package (`.changeset/*.md`), **including `@oktis-works/cms` whenever `CMS_VERSION` changes** (which is every product bump).
2. Consume changesets: `bun run version-packages` (bumps package versions, writes each package `CHANGELOG.md` entry, syncs `CMS_VERSION` and regenerates app versions). The changeset files are removed by this step — never re-add a changeset for a bump already consumed.
3. Bump the product version in root `package.json` (Patch for fixes, Minor for features, Major for breaking). Choose it from the top of `packages/cms/CHANGELOG.md` (§2.11) — never reuse a version that already has an entry and never derive it from npm.
4. Re-sync anchors: `bun run sync-version --write` (then `bun run sync-version` to validate).
5. Verify the npm carrier: `packages/cms/package.json` version is **higher** than `npm view @oktis-works/cms version`, and `packages/cms/CHANGELOG.md` has an entry for that new version. If the version is not ahead of npm, the published `CMS_VERSION` will lag and the release must not proceed.
6. Run `bun run build`, `bun run test:run`, `bun run lint` and `bun run typecheck` (the same CI gates).
7. Commit with a conventional commit message (English), e.g. `chore(release): v3.0.0`.
8. Push the release branch: `git push origin release/vX.Y.Z`.
9. Merge the PR to `main` — the merge creates a `push` on `main`, which fires `publish.yml` (npm publish). If the event is lost, recover with `gh workflow run publish.yml --ref main`.
10. Watch the main CI run; when green, npm publish runs automatically. After it finishes, confirm `npm view @oktis-works/cms version` matches the bumped version and the published `dist/sdk/validation/compatibility.js` exports `CMS_VERSION` equal to the root product version. `packages/cms/CHANGELOG.md` must already carry the `## <version>` entry generated by `version-packages`. If the carrier lags, cut another `@oktis-works/cms` patch release immediately — never reuse a published version.

## 4. Custom Field Types via Plugins
When implementing custom field types via plugins, follow these rules:

### Backend (Core + API + Plugin Runtime)
- **Field Type Registry:** New field types are registered in `field_type_extensions` table via `FieldTypeExtensionService`.
- **Plugin API:** Plugins register field types via `api.addFieldType(definition)` in their `register()` function.
- **Manifest:** Field types are declared in `manifest.json` under `fieldTypes[]` array.
- **Permissions:** Require `field-types:register` permission in manifest.
- **Build Order:** Modules build in dependency order (validation → types → config → database → auth → plugin-sdk → plugin-runtime → theme-sdk → theme-runtime → core → api-client → ui → cli).

### Admin Frontend
- **FieldTypePicker:** Automatically loads plugin field types from `/api/v1/field-types`.
- **FieldSettingsEditor:** Renders plugin config component via dynamic import of `adminComponentPath`.
- **FieldRenderer:** Renders plugin renderer component via dynamic import of `adminRendererPath` (fallback to `adminComponentPath`).
- **Vite Alias:** `@/plugins/*` resolves to `../../../plugins/*/admin` for dynamic imports (monorepo dev only).
- **Fallbacks:** If plugin component fails to load, show JSON editor (config) or textarea (renderer).

### Plugin Development
- **Manifest:** Declare `fieldTypes[]` with `type`, `label`, `category`, `icon`, `adminComponentPath`, `adminRendererPath`, `configSchema`.
- **Components:** Create `admin/components/FieldName.tsx` (config) and `admin/components/FieldNameRenderer.tsx` (renderer).
- **Permissions:** Declare `field-types:register` in manifest permissions.
- **Example:** See `plugins/mermaid-field/` for complete example.

## 5. Build & Lint Rules
* **Build Order:** Two-step build: `tsc -p packages/cms/tsconfig.build.json` (outputs `dist/server`, `dist/sdk`, `dist/cli`) then `vite build packages/cms/src/admin` (outputs `dist/admin`). `scripts/build-order.mjs` and the 19-target loop are deleted.
* **Typecheck:** Run `bun run typecheck` (single `tsc --noEmit` over the single package, excludes plugins directory).
* **Lint:** Run `bun run lint` (Oxlint; ignores `packages/cms/src/cli/scaffold.test.js`).
* **Tests:** Run `bun run test:run` before committing.

## 6. Module Boundary Rules (replaces Cross-Package Import Rules)
A module may only import modules that build BEFORE it in the dependency order. The dependency direction is:

```
sdk (types, field contract, plugin API, theme API)
        ▲
        │
server modules ──▶ db ──▶ config
        ▲
        │
admin (SPA) ──▶ HTTP API only (no server imports)
cli ──▶ server modules (build/deploy/migrate) + sdk
```

Rules:
- No module imports another module's internals; cross-module calls go through the module's `service.ts`.
- The SPA imports only `sdk/types` and its own code. It never imports server modules.
- Plugins import `@oktis-works/cms/sdk`; they never import server internals.
- The old cross-package rule (AGENTS §6) becomes unnecessary and is replaced by a cycle check (`madge`-style script or `tsc` project references).

## 7. Language Standard (English everywhere)
Everything the agent writes in this repository is **English-only**:
* **Commit messages:** English, full Conventional Commits (see §1).
* **Code comments:** every comment, JSDoc block, docstring and inline note in source files must be written in English — no Portuguese (or other natural language) comments in code.
* **Identifiers & docs:** variable/function/type names, string literals exposed to users of the API, and developer documentation (PLUGIN.md, README, ADRs, plan/scratch files committed to the repo) are written in English.
* Existing legacy comments in other languages may remain untouched unless the task explicitly includes translating them.

## 8. Migration Safety Rules
To prevent migration-related failures (based on bugs fixed in v0.36.9):

* **Run acceptance test before submitting migrations:** Always execute `packages/database/scripts/postgres-upgrade-acceptance.mjs` (tests upgrade V018 → V025+).
* **Pool max must have a fallback:** Use `max: config.maxConnections ?? 10` in `postgresConnection`. Passing `max: undefined` to postgres.js creates a single-connection pool, causing `reserve()` to deadlock against `assertSupportedServerVersion()`.
* **Reserved connections need `.begin()` shim:** The object returned by `pool.reserve()` lacks `.begin()`. Wrap it with `wrapReservedConnection` to add `BEGIN`/`COMMIT`/`ROLLBACK` on the same session — the migration runner calls `sql.begin()` on all connections.
* **Preflight regex must filter `'set'`:** The regex `/\b(?:UPDATE|DELETE\s+FROM)\s+([a-z_][a-z0-9_]*)/gi` matches `DO UPDATE SET` from `ON CONFLICT` clauses, capturing `'set'` as a table name. Explicitly filter `table === 'set'`.
* **Runner must update `schema_bootstrap.schema_version`:** After applying `core_schema` migrations, set `schema_version` to the highest applied version (not only in `adoptLegacy` path).
* **CI step for acceptance:** Use `timeout-minutes: 5` and run with `node` (not `bun`) — postgres.js pool behavior differs in Bun for small/undefined pools.
* **No references to non-existent columns:** The `schema_bootstrap` table has no `status` column — do not write `SET status = 'ready'` in migrations.
* **`db:migrate` always resolves the `default` tenant:** Even when all pending migrations are `core_schema` domain, `prepareDb` must run with `createDefaultTenant: true` and `resolveTenant: true`. The migration runner calls `SELECT set_config('app.current_tenant_id', ${tenantId}, true)` inside `applyMigration`, and an empty `tenantId` causes PostgreSQL to throw `invalid input syntax for type uuid: """` when casting to UUID for RLS. Never skip tenant resolution based on migration domain.

## 9. Tenant Context & RLS Rules
The entire system is multi-tenant with PostgreSQL Row Level Security (RLS). Violations cause cross-tenant data leaks.

* **Always establish tenant context before database operations:** Use `establishTenantContext(tenantId)` or `runWithTenantTransaction(tenantId, fn)`. The context is stored in `AsyncLocalStorage` and mirrors to Postgres via `SET app.current_tenant_id = '...'`.
* **Never bypass RLS with superuser connections in application code:** Admin operations that need cross-tenant access must use explicit `SET LOCAL row_security = off` inside a transaction, never globally.
* **`getCurrentTenantIdSync()` is the only synchronous accessor:** It reads strictly from `AsyncLocalStorage` — the module-level `_fallbackContext` is process-wide and **must not** be used for per-request decisions (it crosses tenants under concurrency).
* **CLI commands default to `default` tenant:** `resolveTenantId()` creates the default tenant on first bootstrap. Explicit `--tenant` required for multi-tenant operations.
* **Tenant isolation in tests:** Each test must call `establishTenantContext()` with a unique tenant ID or use the test utilities that auto-isolate.

## 10. Event Store Idempotency Rules
The event bus uses a persistent `EventStore` with idempotency guarantees.

* **Event IDs must be globally unique (UUID v4):** Duplicate IDs are ignored via `ON CONFLICT (id) DO NOTHING` — handlers never re-execute for the same event.
* **Persistence before processing:** `EventStore.persist(event)` **must** be called before dispatching to handlers. The bus does this automatically; custom emitters must follow the same pattern.
* **Mark processed only after ALL handlers succeed:** `EventStore.markProcessed(eventId)` is called after the full handler chain. If any handler throws, the event stays unprocessed and is retried (up to 2 attempts by default).
* **Dead Letter Queue (DLQ) is durable:** Failed events go to `dead_letter_events` table with error + attempt count. Survives restarts. Monitor and replay manually.
* **Never emit events outside tenant context:** Events carry `tenantId` from the current context. Emitting without context creates orphan events with `tenant_id = NULL`.

## 11. Plugin & Theme Compatibility Rules
Semantic versioning governs extension compatibility. The CMS version is the anchor.

* **Manifest MUST declare `compatibility.okcms`:** A valid semver range (e.g., `^3.0.0`, `>=3.0.0 <3.2.0`). Missing or invalid range blocks install/load.
* **Plugin loader validates at load time:** `PluginLoader.loadPlugin()` throws if `!satisfies(CMS_VERSION, range)`. The check runs **before** dynamic import of the entry point.
* **Theme renderer validates at render time:** Same check in `theme-runtime` before loading theme components.
* **Dependencies between plugins use semver ranges too:** `manifest.dependencies[].versionRange` must be satisfied by the target plugin's version.
* **Never hardcode CMS_VERSION in extensions:** Read it from the host at runtime via `api.cmsVersion` or the `PLUGIN_API_VERSION` env var injected by the loader.
* **Theme engine is Solid-only in 3.0.0:** `render.engine` must be `solid`; `react` fails with `THEME_ENGINE_UNSUPPORTED` and a migration link.

## 12. Database Provider Abstraction Rules
The database layer supports **PostgreSQL 16+ only**.

* **All SQL is written in PostgreSQL dialect.** There is no `translateProviderSql()` — migrations and baseline schema target Postgres natively.
* **Capabilities dictate feature availability:** Check `getDatabaseCapabilities().rowLevelSecurity`, `.advisoryLocks`, `.transactionalDdl` before using provider-specific features. PostgreSQL provides `rowLevelSecurity: true`, `advisoryLocks: true`, `transactionalDdl: true`, `jsonType: 'jsonb'`, `namespaceStrategy: 'schema'`.
* **Schema snapshot is provider-specific:** `schema.sql` (Postgres). Update it when changing the baseline.
* **Connection pooling defaults:** Postgres `max: 10`. Use `config.maxConnections ?? 10`.

## 13. Cache Invalidation Rules
Tag-based invalidation (`TaggedCacheIndex`) is the primary cache strategy.

* **Tag index is eventually consistent:** Concurrent `setWithTags` may lose a key registration (last write wins). Acceptable for cache — worst case is a stale entry until TTL.
* **Tag index TTL extends entry TTL by 30s:** `invalidateTag` can find and delete keys even after the entry expires.
* **Invalidation is fire-and-forget:** `invalidateTag` returns count of deleted keys but does not wait for replicas. Do not rely on immediate cross-instance consistency.
* **Never use raw cache keys for invalidation:** Always tag related entries (`entity:123`, `collection:posts`, `tenant:abc`) and call `invalidateTag('entity:123')`.
* **Redis is optional:** cache falls back to an in-process TTL cache; rate limiting falls back to per-instance counters. Multi-instance deployments must enable Redis for coherent rate limits and cache invalidation (documented limitation).

## 14. Field Registry & Schema Contracts
The field type system is the contract between core, plugins, and admin UI.

* **Built-in types are registered at startup:** `FieldTypeExtensionService.registerBuiltins()` runs during `core` initialization. Plugin types register via `api.addFieldType()` in their `register()` function.
* **Config schema is JSON Schema (draft-07):** `FieldTypeDefinition.configSchema` validates plugin configuration in the admin. Invalid config blocks field creation.
* **Renderer components must be self-contained:** `adminRendererPath` component receives `{ value, config, field }` and must not depend on external admin state. Fallback is `<textarea>` showing raw JSON.
* **Field values are stored as JSONB in `field_values.value`:** The `config` column stores the field type's configuration. Do not add columns to `field_values` — extend via `config` or custom field types.
* **Field type registry is cached:** `/api/v1/field-types` is cached by the admin. After registering a new type, the admin must refresh (or the server must restart).
* **One renderer for all 35 types:** `FieldRenderer` and `FieldRendererFactory` merged. `GF-01` closed — every built-in type renders and round-trips in content editor, theme customizer, repeaters/groups, and nested layouts. Plugin renderers are the only override.

## 15. Build & Deployment Invariants
These invariants must hold for every release.

* **`bun run build` must succeed on fresh checkout:** No pre-existing `dist/` or `node_modules/`. Build is two steps: `tsc -p packages/cms/tsconfig.build.json` + `vite build packages/cms/src/admin`.
* **Typecheck runs on all packages EXCEPT plugins:** `tsc --noEmit -p tsconfig.typecheck.json` excludes `plugins/**` (they have their own tsconfig).
* **CLI scaffold test is lint-ignored:** `packages/cms/src/cli/scaffold.test.ts` uses dynamic patterns that ESLint cannot parse — it is explicitly ignored in `.eslintrc.json`.
* **Worker process is a separate entry point:** `packages/cms/src/server/main.ts` runs the job queue with `--worker` flag. It shares the same codebase but has its own build output. Changes to `core` events/queues require worker rebuild.
* **Admin is a Solid SPA:** Built to `packages/cms/dist/admin`. Served statically by the API in production. API routes under `/api/v1/**`, admin under `/admin/**` (or admin host `/`), public under `/`.

### 15.1. Infrastructure source-of-truth contract
* **Source of truth:** Files under `infrastructure/**` are canonical; `okcms init` copies them. `packages/cli/src/assets.ts` and `sync-infrastructure.ts` are deleted; CI validates file presence and drift-free templates via `git diff --exit-code`.
* **`docker/` vs `infrastructure/docker/`:** They are intentionally different and must not be unified:
  * `docker/Dockerfile` (monorepo root) — local development build. Copies all workspaces (`apps`, `packages`, `plugins`) and installs with `--filter '@oktis-works/*'`.
  * `infrastructure/docker/Dockerfile` — production build for user projects (via `okcms init`). Installs `--production` only.
  * `docker/entrypoint.sh` and `infrastructure/docker/entrypoint.sh` are identical (harmless redundancy).
* **User-facing paths (`okcms init`):** The scaffolded project gets `docker/Dockerfile`, `docker/entrypoint.sh`, `docker-compose.infra.yml`, `docker-compose.deploy.yml`, `docker-compose.app.yml`, and `deploy/nginx/` — all written from `infrastructure/**`.

### 15.2. Changelog + Changeset enforcement (every package change)
* **Every package change requires BOTH — never one or the other:**
  1. A changeset in `.changeset/*.md` declaring the package, bump type (patch/minor/major), and a description in English. This is the source of truth for release automation (`bun run version-packages` consumes it, bumps versions, writes CHANGELOGs, and prepares manifests for publish).
  2. An entry in the package's own `CHANGELOG.md` documenting what changed, in which version, and why. This is the documentation for the consumer — it is not auto-generated by the changeset; the changeset only inserts the "Updated dependencies" block. The descriptive text must be reviewed and confirmed in the CHANGELOG.

* **Why both are mandatory and complementary:**
  * Changeset without CHANGELOG leaves the consumer without knowing what changed.
  * CHANGELOG without changeset makes the package not be bumped or published, leaving the CHANGELOG orphaned from a version.

* **CI enforcement:** The job `check-changelog-and-changeset` runs on every PR. It detects which packages changed (diff vs `main`), verifies a changeset exists for each, and verifies each package's `CHANGELOG.md` has an entry for the current version. Failing this job blocks the merge.

* **Workflow:**
  ```bash
  # 1. Create a changeset for each changed package
  bun run changeset   → select package → patch/minor/major → description in English

  # 2. Edit each changed package's CHANGELOG.md, adding a `## <version>` block
  #    with ### Patch Changes (or Minor/Major) and a description of what changed.

  # 3. Commit both before opening/merging the PR
  ```

* **Release branches — consumed changesets:** a branch prepared with `bun run version-packages` no longer has changeset files by design: the version bump itself (package version higher than `main`) plus the new `CHANGELOG.md` entry are the permanent record. Never re-add a changeset for a bump already consumed; `check-changelog-and-changeset` accepts a package whose version was bumped relative to `main`.

## 16. Mandatory Pre-Merge CI/CD Validation
Before pushing a release branch to GitHub, the agent MUST execute the full CI/CD test suite locally **until zero errors remain**. This prevents failed CI runs and broken PRs.

### 16.1. Changeset Version Bump (MANDATORY before release)
**ALWAYS** create changesets for modified packages and run `bun run version-packages` BEFORE bumping root version:
```bash
# 1. For each modified package, create changeset:
bun run changeset
#    - Select modified packages (cli, core, database, auth, etc.)
#    - Type: patch (fix), minor (feat), major (breaking)
#    - Description in English (conventional commit style)

# 2. Consume changesets and bump package versions + sync CMS_VERSION:
bun run version-packages
#    - This runs: changeset version + sync-version --write + generate-versions
#    - Verifies root package.json version matches intended release

# 3. ONLY THEN commit + push the release branch
```

**NEVER skip this** — package versions are independent of root (Changesets). Without changeset, packages don't publish with the fix/feat.

### 16.2. Release Branch Origin (MANDATORY)
**ALWAYS** create the release branch from `main` (updated), **never** from another feature branch:
```bash
# Correct:
git checkout main
git pull origin main
git checkout -b release/vX.Y.Z

# Incorrect (avoids divergence, orphan commits, unnecessary conflicts):
git checkout feature/something
git checkout -b release/vX.Y.Z
```

**Reason:** The release branch must contain exactly what's in `main` + release changes (changesets, version bump, sync). Different origin brings dirty history and breaks `create-release-pr.yml` which expects `release/**` from `main`.

### Required local validation sequence (run in order, repeat until all pass):

```bash
# 1. Full test suite (unit + integration)
bun run test:run

# 2. API plugin source drift check
bun run check:api-drift

# 3. Audit contracts (migration headers, schema tables, provider matrix, docs)
bun run audit:contracts

# 4. Provider compatibility matrix
bun run check:provider-matrix

# 5. PostgreSQL acceptance (fresh schema + upgrade matrix V018→latest)
OKCMS_ACCEPTANCE_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/postgres bun run test:postgres

# 6. Build all packages
bun run build

# 7. PostgreSQL historical upgrade acceptance (run with node, not bun)
OKCMS_ACCEPTANCE_DATABASE_URL=postgresql://postgres:postgres@localhost:5432/postgres node packages/database/scripts/postgres-upgrade-acceptance.mjs

# 8. Typecheck (all packages except plugins)
bun run typecheck

# 9. Lint
bun run lint
```

### Rules:
* **Repeat the entire sequence** if ANY check fails. Fix the root cause, then re-run from step 1.
* **Minimum 3 consecutive clean runs** required before pushing the release branch (proves no flaky tests).
* **All checks must use the same commands as `.github/workflows/ci.yml`** (see §3).
* **Never push the release branch** until the full sequence passes 3x consecutively.

## 17. Module Boundaries & Architecture Invariants
* **Single process topology:** One Node 22 process by default serves API + web + admin + jobs. Worker mode (`--worker` / `okcms worker`) for horizontal scale.
* **Module boundaries are folders:** `packages/cms/src/server/modules/*` own their domain; cross-module calls via `service.ts`.
* **Dependency direction:** `sdk` → `server modules` → `db` → `config`; `admin (SPA)` → HTTP API only; `cli` → `server modules` + `sdk`.
* **Deprecation policy:** 16 artifacts retired in 3.0.0; `@oktis-works/validation` shim deprecated in 3.0.1, removed from repo/matrix in 3.1.0; never `npm unpublish`; `@oktis-works/cms` and `create-okcms` are the only permanent publishables.
* **Solid-only themes:** `render.engine` must be `solid`; React themes fail with `THEME_ENGINE_UNSUPPORTED`.
* **Redis optional:** cache/rate-limit fall back to in-process; multi-instance must enable Redis.
* **pg-boss jobs:** replaces BullMQ; handlers keep same payloads.