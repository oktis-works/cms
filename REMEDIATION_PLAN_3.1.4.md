# OkCMS 3.1.4 — Remediation Plan (findings from the admin / themes / plugins / API audit)

Status: **executed** — all 18 findings fixed and verified (see §8)
Branch: `release/v3.1.4` (created from `main` at `f0861a0`)
Version anchor: `packages/cms/package.json#version` → `3.1.4` (was `3.1.3`)

This document is the single record of every finding raised in the audit, its root
cause, the permanent fix applied, and the checklists used to execute and verify it.
Nothing here is a workaround: each item removes the cause, not the symptom.

---

## 0. Scope and method

* **Coverage:** the 18 findings below (3 critical, 6 high, 6 medium, 3 low). They
  consolidate the 22 items of the audit report: duplicate observations (the same
  defect seen from the API and from the Admin) were merged per root cause.
* **Method:** every finding was re-verified against the current source before being
  fixed. Evidence is given as `path:line`.
* **Definition of done:** the finding's root cause is removed in code **and** a
  mechanical check (script or test) fails if it is reintroduced, unless the item is
  purely documentation.
* **Out of scope (explicit):** translating the 12 partially-translated Admin locales
  (640 keys each) and translating the legacy Portuguese bodies of `PLUGIN.md` /
  `docs/plugin-development*.md`. These are content workstreams, not code defects;
  AGENTS §7 exempts pre-existing legacy text from translation. Factual errors inside
  those documents *are* fixed (items A1, A2, A5).

### Phases

| Phase | Content | Gate to leave the phase |
|---|---|---|
| F0 | Branch, baseline, inventory | `git status` clean, baseline checks recorded |
| F1 | Critical findings C1–C3 | plugin type renders, admin page renders, install passes |
| F2 | High findings A1–A6 | contract/doc/CI checks green |
| F3 | Medium findings M1–M6 | schema + admin + checker checks green |
| F4 | Low findings L1–L3 | unit tests green |
| F5 | Release hygiene | changeset, CHANGELOG, version sync, full gate |

---

## 1. Findings index

| ID | Severity | Area | Summary | Root cause |
|---|---|---|---|---|
| C1 | Critical | Admin | Plugin menu/submenu pages render the Dashboard | `plugins/*` route points at `Dashboard`; `PluginPageHost` is dead code |
| C2 | Critical | Plugins | Both shipped plugins cannot be installed or activated | `compatibility.okcms: ^1.0.0` vs `CMS_VERSION 3.1.3` |
| C3 | Critical | Fields | `mermaid` field type never appears in the field picker | `category: "content"` is not a `FieldCategory`; registry drops it silently |
| A1 | High | SDK | Documented `api.adminApi` does not exist | Runtime exposes `api.admin` only |
| A2 | High | Docs | `PLUGIN.md` documents non-existent packages and APIs | Spec written against pre-3.0 module layout |
| A3 | High | API | `public: true` plugin routes are unreachable without a token | Blanket `api.use('/api/v1/*', authMiddleware)` runs before dispatch |
| A4 | High | API | Documented route paths (`/my-plugin/ping`) never match | Dispatcher matches paths relative to `/api/v1/plugins/<name>` |
| A5 | High | API | `GET /api/v1/hooks/catalog` is documented and scaffolded but not served | Catalog mounted only at `/hooks` |
| A6 | High | CI | Compatibility/category regressions of plugins are not gated | `check:theme-compat` only scans `themes/` and compares majors only |
| M1 | Medium | Plugins | `editor-slot-example` admin slot returns 404; `mermaid-field` cannot even be rebuilt | No bundle for the example plugin, and the bundler's Admin dependency fallback pointed at directories that no longer exist |
| M2 | Medium | DB | Invalid `category` values can be persisted | No `CHECK` on `field_type_extensions.category` |
| M3 | Medium | Themes | Admin/API report `engine: 'react'` as valid | `ThemeBuildStatus` and `describeThemeBuild` still accept React |
| M4 | Medium | CI | Admin route check tolerates unknown routes | Extras are printed but never fail the check |
| M5 | Medium | Config | Project identity is stale (`blacklotuscms-v2`, `activeTheme: ""`) | Config never updated after the rename |
| M6 | Medium | Admin | A type with an unknown category disappears from the picker | `FieldTypePicker` only renders the five known groups |
| L1 | Low | Admin | Dead comment points at `astro.config.mjs` | File no longer exists |
| L2 | Low | API | No test covers plugin route dispatch (public/namespaced) | Dispatch was only exercised through the HTTP stack |
| L3 | Low | Plugins | `mermaid-field` declares its field type twice | Imperative `addFieldType()` duplicates `manifest.fieldTypes` |

---

## 2. Critical

### C1 — Plugin admin pages are unreachable

**Symptom.** Clicking a plugin page in the Admin sidebar (e.g. *Mermaid* →
`/plugins/mermaid-field/diagrams`) shows the Dashboard. No plugin page can ever be
displayed.

**Evidence.**
* `packages/cms/src/admin/src/App.tsx:88` — `<Route path="plugins/*" component={Dashboard} />`.
* `packages/cms/src/admin/src/ext/PluginPageHost.tsx` — component that resolves
  `menuPages`/`submenuPages` by slug; **never imported anywhere**.
* `packages/cms/src/admin/src/ext/slots.tsx:246` — sidebar link is
  `href={/plugins/${page.slug}}`, and slugs arrive namespaced from
  `packages/cms/src/server/http/routes/plugins/extensions.ts:60` (`menuSlugFor` →
  `plugin/page`).

**Root cause.** The wildcard route was wired to the Dashboard as a placeholder and the
host component was never connected, so the URL shape (`/plugins/<plugin>/<page>`),
the slug shape (`<plugin>/<page>`) and the renderer never met.

**Definitive fix.**
1. `App.tsx`: keep the `plugins/*` route (the URL contract stays the same) but render a
   `PluginPageRoute` wrapper that reads the splat param and passes it to
   `PluginPageHost` as `slug`.
2. The wrapper is the only consumer of `PluginPageHost`; the component stops being
   dead code.
3. `PluginPageHost` keeps its explicit error state for slugs that are not registered,
   so a broken link is visible instead of silently showing the Dashboard.

**Files.** `packages/cms/src/admin/src/App.tsx`,
`packages/cms/src/admin/src/ext/PluginPageHost.tsx` (unchanged contract).

**Execution checklist.**
- [x] Lazy import `PluginPageHost` in `App.tsx`.
- [x] Add `PluginPageRoute` reading `params['*']`.
- [x] Point `plugins/*` at `PluginPageRoute`.
- [x] Confirm `check:admin-routes` still finds `plugins/*` (no inventory drift).

**Validation checklist.**
- [x] `bun run check:admin-routes` → 0 missing.
- [x] `bun run typecheck`.
- [x] `bun run build` (Admin bundle compiles with the new route).

### C2 — Shipped plugins are incompatible with the running CMS

**Symptom.** `okcms plugin:install` refuses both bundled plugins; activating them in
the Admin fails with a compatibility error. The plugin runtime would also reject them
at load time.

**Evidence.**
* `plugins/mermaid-field/manifest.json:8` → `"compatibility": { "okcms": "^1.0.0" }`.
* `plugins/editor-slot-example/manifest.json:11` → same.
* `packages/cms/src/sdk/validation/compatibility.ts` → `CMS_VERSION = '3.1.3'`;
  `^1.0.0` does not satisfy `3.1.3`.
* `packages/cms/src/cli/installer.ts:59` → `assertCompatible(...)` throws.
* `packages/cms/src/server/modules/plugin/service.ts:365` → activation validates the
  same range.

**Root cause.** The manifests were written for the 1.x line and never migrated when the
product moved to 3.x; nothing in CI validated them, so the drift shipped.

**Definitive fix.** Declare the real supported range `^3.0.0` in both manifests (the
3.x line, which is what the code targets), and gate it in CI (A6).

**Files.** `plugins/mermaid-field/manifest.json`, `plugins/editor-slot-example/manifest.json`.

**Execution checklist.**
- [x] `mermaid-field` → `^3.0.0`.
- [x] `editor-slot-example` → `^3.0.0`.
- [x] Documentation examples updated (A2) so new plugins copy the right range.

**Validation checklist.**
- [x] `node scripts/check-theme-compatibility.mjs` (extended in A6) validates both.
- [x] Unit: `assertCompatible('plugin', manifest, CMS_VERSION)` no longer throws.

### C3 — Custom field type silently disappears

**Symptom.** `mermaid` is registered and persisted, but never listed by
`GET /api/v1/field-types`, so it cannot be selected in *Custom Fields*.

**Evidence.**
* `plugins/mermaid-field/manifest.json:18` → `"category": "content"`.
* `plugins/mermaid-field/index.js:16` → `category: 'content'` again.
* `packages/cms/src/server/modules/fields/types/registry.ts:3` →
  `FieldCategory = 'basico' | 'conteudo' | 'escolha' | 'relacional' | 'estrutura'`.
* `registry.ts:98` — `listFieldTypesByCategory` writes into
  `result[definition.category]` and drops the entry when the bucket does not exist.

**Root cause.** Three layers accepted any string: the manifest validator only checked
`typeof === 'string'`, `addFieldType` cast it into `FieldCategory`, and the DB column
had no constraint. The registry then discarded the value without an error.

**Definitive fix (four layers, so the class of bug cannot come back).**
1. Manifest validation (`plugin-runtime/manifest.ts`) rejects categories outside
   `FIELD_TYPE_CATEGORIES`, with the allowed list in the message.
2. Runtime registration (`plugin-api.ts#addFieldType`) rejects the same values before
   they reach the registry.
3. `FieldTypeExtensionService` normalizes the persisted value; the DB gains a `CHECK`
   constraint (M2).
4. The shipped manifest and `index.js` use `conteudo`; the duplicated imperative
   declaration is deleted (L3) so the manifest is the single source.

**Files.** `packages/cms/src/server/modules/plugins/runtime/manifest.ts`,
`packages/cms/src/server/modules/plugins/runtime/plugin-api.ts`,
`plugins/mermaid-field/manifest.json`, `plugins/mermaid-field/index.js`.

**Execution checklist.**
- [x] Validate `category` in `validateManifestV2`/manifest checks.
- [x] Validate `category` in `addFieldType`.
- [x] Fix the plugin manifest to `conteudo`.
- [x] Remove the duplicated imperative registration.

**Validation checklist.**
- [x] Unit test: manifest with `category: 'content'` produces an issue.
- [x] Unit test: `addFieldType` with an invalid category throws.
- [x] `check:plugin-compat` (A6) reports the plugin as valid.

---

## 3. High

### A1 — `api.adminApi` is documented, `api.admin` is exposed

**Symptom.** A plugin written exactly as `docs/plugin-development.md` instructs crashes
with `Cannot read properties of undefined (reading 'addMenuPage')`.

**Evidence.** `docs/plugin-development.md:207-295` and the `.pt-BR` twin use
`api.adminApi`; `packages/cms/src/sdk/plugin/types.ts:130` declares
`admin: PluginAdminApi` and `plugin-api.ts:97` declares
`readonly admin: PluginAdminApi`, while `plugin-api.ts:991` exposes
`admin: adminApi`.

**Root cause.** The public name was chosen late; the documentation kept the draft name
and no type-level test linked docs to the runtime object.

**Definitive fix.** `admin` is the canonical name. The runtime exposes the *same
object* under `adminApi` as a deprecated alias, typed in `PluginAPI`, so plugins already
written against the published docs keep working; every document now teaches `api.admin`.

**Files.** `packages/cms/src/sdk/plugin/types.ts`,
`packages/cms/src/server/modules/plugins/runtime/plugin-api.ts`,
`docs/plugin-development.md`, `docs/plugin-development.pt-BR.md`, `PLUGIN.md`.

**Execution checklist.**
- [x] Add `readonly adminApi: PluginAdminApi` with `@deprecated` JSDoc.
- [x] Map `adminApi` to the same instance in `createPluginApi`.
- [x] Replace `api.adminApi` with `api.admin` in all docs.

**Validation checklist.**
- [x] `bun run typecheck`.
- [x] Unit test: `api.admin === api.adminApi`.

### A2 — `PLUGIN.md` documents packages and APIs that do not exist

**Symptom.** Following §14/§15 of `PLUGIN.md` produces `Cannot find module
'@oktis-works/core'` and routes that ignore `requireAuth`.

**Evidence.**
* `PLUGIN.md:797,817` → `@oktis-works/core`; `PLUGIN.md:839,1011` →
  `@oktis-works/database`; `PLUGIN.md:727,801` → `apps/web`.
* `PLUGIN.md:893-943` → `requireAuth` on `RouteDefinition`; the real field is
  `public` (`sdk/plugin/types.ts:383-391`).
* `PLUGIN.md:957-1025` → `api.addThemeDataProvider`, `theme:data:user`,
  permission `theme-data:provide`; none exist in the runtime or in the 23-entry
  permission catalogue.
* `PLUGIN.md:255`, `docs/plugin-development*.md:355,473,605` → `@oktis-works/ui`
  and `@oktis-works/plugin-sdk`, both unpublished since 3.0.0
  (`@oktis-works/cms/admin/ui`, `@oktis-works/cms/sdk/plugin`).

**Root cause.** The specification predates the 3.0.0 package merge and was never
revised; no check compares documented imports with the published `exports` map.

**Definitive fix.** Rewrite the affected sections against the real surface:
`public: true` instead of `requireAuth`, the real permission names, real deep imports
(`@oktis-works/cms/sdk/plugin`, `@oktis-works/cms/admin/ui`), the real request helpers
(`getCurrentTenantIdSync`, `runWithTenantTransaction`), and the real theme hook points
(`theme:before:render`, `theme:after:render`). The fictional theme-data provider
section is replaced by the supported theme SDK bridge (`sdk.hooks`/`sdk.plugins`).

**Files.** `PLUGIN.md`, `docs/plugin-development.md`, `docs/plugin-development.pt-BR.md`.

**Execution checklist.**
- [x] Replace `@oktis-works/{plugin-sdk,ui,core,database}` references.
- [x] Replace `requireAuth` with `public` in every example and table.
- [x] Replace the `addThemeDataProvider` / `theme:data:user` / `theme-data:provide`
      section with the supported contract.
- [x] Update compatibility examples to `^3.0.0`.

**Validation checklist.**
- [x] `grep -n "@oktis-works/plugin-sdk\|@oktis-works/ui\|api.adminApi" PLUGIN.md docs/plugin-development*.md` → no hits.
- [x] The remaining mentions of `requireAuth`, `addThemeDataProvider` and
      `theme:data:user` are the sentences that state those names do not exist.
- [x] Every documented import path exists in `packages/cms/package.json#exports`.

### A3 — Public plugin routes require a token

**Symptom.** A webhook route declared `public: true` answers `401 Missing or invalid
authorization header/cookie`. Plugin routes also run twice through the plugins router
middleware chain.

**Evidence.**
* `packages/cms/src/server/app.ts:120` — `api.use('/api/v1/*', authMiddleware)` is
  registered before every API route and **returns 401** when no token is present
  (`middleware/auth.ts:29`).
* `packages/cms/src/server/app.ts:134` mounts `/api/v1/plugins` *before*
  `await mountPluginRoutes(api)` (line 154), so the dynamic dispatcher is the last
  match in the chain.

**Root cause.** Authentication was made a property of the URL prefix instead of the
route, so a route could never opt out; the plugin dispatcher was added afterwards and
inherited the blanket guard.

**Definitive fix.** Mount the plugin dispatcher on the parent app **before** the API
sub-app and let it fall through (`next()`) when no plugin route matches. The dispatcher
already applies `authMiddleware` itself when a candidate requires it, so private routes
keep their guarantees, while `public: true` routes are reachable without credentials and
without CSRF. Non-plugin paths under `/api/v1/plugins/**` fall through to the existing
plugins router unchanged.

**Files.** `packages/cms/src/server/app.ts`,
`packages/cms/src/server/http/routes/plugins/mount.ts`.

**Execution checklist.**
- [x] `dispatchRequest(c, next)` calls `next()` when there are no candidates.
- [x] `mountPluginRoutes(app)` runs before `app.route('/', api)`.
- [x] `authMiddleware` still wraps private candidates.

**Validation checklist.**
- [x] Unit test: public candidate dispatches without auth.
- [x] Unit test: unknown plugin path falls through to `next()`.
- [x] Unit test: private candidate still invokes auth.

### A4 — Documented plugin route paths never match

**Symptom.** `api.addRoute({ path: '/my-plugin/ping' })` (the documented form) registers
fine, but `GET /api/v1/plugins/my-plugin/ping` answers 404.

**Evidence.** `docs/plugin-development.md` examples use
`path: '/meu-plugin/ping'`; `mount.ts:14-18` strips
`/api/v1/plugins/<name>` and matches the remainder (`/ping`) against
`route.path` via `matcher.ts` (segment-count equality), so a namespaced path can never
match.

**Root cause.** Two conventions coexisted (absolute-with-plugin-name in docs,
relative in the matcher) and `addRoute` accepted both without normalizing.

**Definitive fix.** Normalize once, in `addRoute`: ensure a leading slash and strip a
leading `/<pluginName>` segment. Both documented and implicit forms therefore map to
the same canonical relative path, and the duplicate-registration guard sees one form.

**Files.** `packages/cms/src/server/modules/plugins/runtime/plugin-api.ts`,
`docs/plugin-development.md`, `docs/plugin-development.pt-BR.md`.

**Execution checklist.**
- [x] Normalize the plugin-name prefix in `addRoute`.
- [x] Document the canonical relative form.

**Validation checklist.**
- [x] Unit test: `/my-plugin/ping` and `/ping` produce the same registered path.
- [x] Unit test: duplicate registration is rejected across both forms.

### A5 — `GET /api/v1/hooks/catalog` does not exist

**Symptom.** The endpoint taught by the docs, by the plugin scaffold comment and by the
API docs map answers 404.

**Evidence.** `app.ts:76` mounts `hooksCatalogRouter` at `/hooks` only;
`routes/hooks/index.ts` defines `GET /`; `scaffold-docs.ts:672` and
`docs/plugin-development.md:8,68,558` reference `/api/v1/hooks/catalog`.

**Root cause.** The catalog was moved out of the `/api/v1` tree during the docs
rework and only the old mount survived.

**Definitive fix.** Serve the catalog at `GET /api/v1/hooks/catalog` (nested route on
the hooks router, same `read:system` guard) and mount the router on the API app so it
inherits tenant + audit middleware. `/hooks` stays as the public discovery alias.

**Files.** `packages/cms/src/server/http/routes/hooks/index.ts`,
`packages/cms/src/server/app.ts`.

**Execution checklist.**
- [x] Add `router.get('/catalog', ...)`.
- [x] `api.route('/api/v1/hooks', hooksCatalogRouter)`.

**Validation checklist.**
- [x] `check:api-drift` unaffected.
- [x] Unit/integration: unauthenticated call → 401, authenticated → 200 with entries.

### A6 — CI cannot catch plugin compatibility or category drift

**Symptom.** C2 and C3 shipped unnoticed even though a compatibility gate exists.

**Evidence.** `scripts/check-theme-compatibility.mjs:10` sets
`THEMES_DIR = join(ROOT, 'themes')`; `satisfiesThemeCompat` compares only the major
number with a regex; `scripts/check-parity.mjs` labels it "theme compatibility".

**Root cause.** The checker was written for themes only, with a heuristic instead of
semver, and plugins were never in its input set.

**Definitive fix.** Extend the checker to `plugins/*/manifest.json` and use real
`semver.satisfies`:
* `compatibility.okcms` must be present and satisfy the product version;
* `fieldTypes[].category` must be one of the five canonical values;
* `fieldTypes[].adminComponentPath` must be declared with the
  `field-types:register` permission;
* `manifestVersion`, when present, must be 1 or 2;
* a plugin that declares Admin extensions must be built by the workspace `build`
  script, since `dist/` is not versioned (M1).

**Files.** `scripts/check-theme-compatibility.mjs`, `scripts/check-parity.mjs`,
`package.json` (script label).

**Execution checklist.**
- [x] Iterate `themes/` and `plugins/`.
- [x] Replace the major-only heuristic with `semver.satisfies`.
- [x] Add the plugin-specific assertions above.

**Validation checklist.**
- [x] Script exits 0 on the fixed tree.
- [x] Temporarily reverting a manifest to `^1.0.0` makes it exit 1 (verified, then reverted).

---

## 4. Medium

### M1 — Plugin admin bundles cannot be produced reliably

**Evidence.**
* `plugins/editor-slot-example/manifest.json` declares `admin.editors[0].componentId`,
  but `plugins/editor-slot-example/dist/` does not exist; `GET /:name/admin-bundle`
  answers 404 (`routes/plugins/index.ts:38-52`) and the Admin falls back to the ⚙
  placeholder with no explanation.
* Building `mermaid-field` failed outright:
  `Rolldown failed to resolve import "mermaid"`. The bundler's fallback
  (`plugin-build.ts#adminRuntimeResolver`) only looked in `apps/admin` and
  `node_modules/@oktis-works/admin` — both pre-3.0 layouts that do not exist here.
* `dist/` is gitignored, so the artifact cannot be the checked-in contract.

**Root cause.** Two stale assumptions: the Admin lives in `packages/cms` now, and the
build pipeline never ran `plugin:build`, so nothing produced or required the bundle.

**Definitive fix.**
1. `adminRuntimeResolver` resolves from the real Admin installations
   (`packages/cms`, `packages/cms/src/admin`, `node_modules/@oktis-works/cms`) and only
   falls back to the legacy paths for old scaffolds.
2. The workspace `build` script builds the admin bundle of every bundled plugin, so the
   artifact always exists next to the code that needs it.
3. The A6 gate requires that the build script covers every plugin that declares admin
   components (the artifact itself is not versioned, the pipeline that produces it is).

**Execution checklist.**
- [x] Fix the resolver candidates in `plugin-build.ts`.
- [x] `bun run build` builds `mermaid-field` and `editor-slot-example`.
- [x] Checker assertion: build script covers every plugin with admin declarations.

### M2 — `field_type_extensions.category` has no constraint

**Evidence.** `migrations/V013__core__field_type_extensions.sql:11` →
`category VARCHAR(50) NOT NULL` with no `CHECK`; `V017` adds `lazy` only.

**Fix.** `migrations/V033__core__field_type_category_check.sql`: normalize the known
legacy value (`content` → `conteudo`) and add a `CHECK` restricted to the five
categories, idempotently (`DROP CONSTRAINT IF EXISTS` first). Baseline `schema.sql`
updated when it carries the table.

**Execution checklist.**
- [x] New migration with the normalization + constraint.
- [x] `bun run audit:contracts` still passes (migration header/domain).

### M3 — API reports React as a valid theme engine

**Evidence.** `packages/cms/src/server/modules/theme/service.ts:20`
`engine: 'react' | 'solid'`; `describeThemeBuild` throws only when the value is neither,
and returns `engine: 'react'` for React manifests — contradicting AGENTS §11
(Solid-only).

**Fix.** Type the status as `'solid'`, and let `describeThemeBuild` return
`status: 'incompatible'` with a `THEME_ENGINE_UNSUPPORTED`-style problem for any other
engine, matching the runtime.

**Execution checklist.**
- [x] Narrow the type.
- [x] Return `incompatible` for `react` with an actionable message.

### M4 — Admin route check cannot fail on unknown routes

**Evidence.** `scripts/check-admin-routes.mjs:104-120` prints extras and exits 0;
docstring says 29 routes while the list has 30; `*` is always reported as extra.

**Fix.** Exit 1 on extras other than the documented `*` catch-all, correct the
docstring/count, and print a single summary line.

**Execution checklist.**
- [x] Fail on unexpected extras.
- [x] Update the header comment.

### M5 — Stale project identity

**Evidence.** `okcms.config.json` → `"name": "blacklotuscms-v2"`, `"activeTheme": ""`.

**Fix.** Set `name: "okcms"` and `activeTheme: "default"` so the local project points at
the theme that is actually installed and built.

### M6 — A registered type with an unknown category is invisible

**Evidence.** `packages/cms/src/admin/src/components/content/FieldTypePicker.tsx:77`
filters `type.category === category.id`; types outside the five groups are never
rendered, with no fallback.

**Fix.** Render an "Other" group for any type whose category is not in
`FIELD_TYPE_CATEGORIES`, so a server-side registry mismatch degrades to "visible and
labelled" instead of "silently missing".

**Execution checklist.**
- [x] Compute the orphan types and render them last.
- [x] Keep the search filter behaviour.

---

## 5. Low

### L1 — Dead comment references `astro.config.mjs`

`packages/cms/src/admin/src/ext/slots.tsx:24-28` documents a Vite alias as living in
`astro.config.mjs`, a file that does not exist. Fix: point at
`packages/cms/src/admin/vite.config.ts`.

### L2 — No direct tests for plugin route dispatch

`mount.ts` is only covered indirectly. Fix: unit tests for candidate matching,
fall-through, public dispatch and namespaced paths.

### L3 — Duplicated field type declaration in `mermaid-field`

`plugins/mermaid-field/index.js:15-48` re-registers the type already declared in
`manifest.json`, which is exactly how C3's category drift happened. Fix: delete the
duplicate; the manifest is the single source of truth.

---

## 6. Validation checklists

### 6.1 Execution checklist (per phase, run in order)

- [x] F0 `git checkout -b release/v3.1.4` from `main`.
- [x] F1 C1, C2, C3 applied.
- [x] F2 A1–A6 applied.
- [x] F3 M1–M6 applied.
- [x] F4 L1–L3 applied.
- [x] F5 changeset + CHANGELOG + `sync-version --write`.

### 6.2 Static gates

- [x] `bun run sync-version`
- [x] `bun run check:i18n`
- [x] `bun run check:admin-routes`
- [x] `bun run check:api-client-coverage`
- [x] `bun run check:theme-compat` (now covers plugins)
- [x] `bun run check:cycles`
- [x] `bun run check:api-drift`
- [x] `bun run check:parity`

### 6.3 Typecheck checklist

- [x] `bun run typecheck` (`tsc --noEmit -p tsconfig.typecheck.json`) — no new errors.
- [x] Admin bundle: `vite build packages/cms/src/admin` succeeds.
- [x] No `any` introduced outside the existing `as any` lazy-route pattern.
- [x] `PluginAPI.adminApi` typed and exported.
- [x] `ThemeBuildStatus.engine` narrowed to `'solid'`; all call sites compile.
- [x] New migration does not affect TypeScript.

### 6.4 Behavioural checks

- [x] Unit: manifest rejects `category: 'content'`.
- [x] Unit: `addFieldType` rejects an invalid category.
- [x] Unit: route path normalization (`/plugin/x` ≡ `/x`).
- [x] Unit: dispatch fall-through and public dispatch.
- [x] Unit: `api.admin === api.adminApi`.
- [x] `bun run test:run` for the touched suites.

### 6.5 Release checklist

- [x] `.changeset/*.md` for `@oktis-works/cms` (patch).
- [x] `packages/cms/CHANGELOG.md` entry `## 3.1.4`.
- [x] `bun run version-packages` / anchor sync.
- [x] `bun run build`.

---

## 7. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Moving the plugin dispatcher changes 401↔404 for unknown plugin paths | Dispatcher falls through to the previous chain, so unknown paths keep the old behaviour |
| Category `CHECK` fails on legacy rows | Migration normalizes `content` → `conteudo` before adding the constraint |
| `plugins/*` route change breaks deep links | URL shape is unchanged; only the component changes |
| Deprecated `adminApi` alias lingers | Typed as `@deprecated`, documented; removal requires a major |
| Extended compatibility checker fails on third-party plugins | It only scans the repository's own `themes/` and `plugins/` |

---

## 8. Execution results

All commands were run on `release/v3.1.4` after the last edit.

| Gate | Command | Result |
|---|---|---|
| Typecheck | `bun run typecheck` | exit 0 |
| Lint | `bun run lint` | 0 errors, 363 pre-existing warnings |
| Build | `bun run build` | exit 0 — `tsc` + Admin SPA + both plugin bundles |
| Tests | `bun run test:run` | 152 files, 1375 tests passed |
| i18n parity | `bun run check:i18n` | 14 locales, baseline respected |
| Admin routes | `bun run check:admin-routes` | 30 expected, 31 found, 0 missing, 1 explicit `*` |
| API client coverage | `bun run check:api-client-coverage` | 102 kept, 0 orphans |
| Extension compatibility | `bun run check:theme-compat` | 1 theme + 2 plugins, all compatible |
| Import cycles | `bun run check:cycles` | 547 modules, no cycles |
| API plugin drift | `bun run check:api-drift` | passed |
| Contracts audit | `bun run audit:contracts` | passed (V033 header/domain included) |
| Changelog + changeset | `bun run check:changelog-and-changeset` | passed |
| Parity harness | `bun run check:parity` | 5/5 |
| Version anchors | `bun run sync-version` | in sync at 3.1.4 |

### Behavioural proof added in this release

| Test file | Covers |
|---|---|
| `plugin-api-contract.test.ts` (7) | category rejection (manifest + runtime), path normalization, duplicate detection, `api.admin === api.adminApi` |
| `mount.test.ts` (3) | fall-through for unknown plugin paths, public dispatch without auth, private routes still authenticated |

### Not verified (and why)

* **Admin visuals / click-through:** no browser was driven, so the plugin page route
  was verified by compile + route inventory, not by rendering it.
* **PostgreSQL acceptance** (`test:postgres`, `postgres-acceptance.mjs`): no database
  was available in this environment. The new migration is additive and idempotent,
  but V018→latest still needs a run before the release branch is merged.
* **Published artifact check** (`npm view`, tarball `CMS_VERSION`): only possible after
  the publish workflow runs on `main` (AGENTS §1/§3).

---

## 9. Consolidated decisions

* **`admin` vs `adminApi`:** the runtime name wins; the documented name survives as a
  deprecated alias on the same object. Removing it is a major-version change.
* **Route paths:** relative to `/api/v1/plugins/<name>` is canonical; the
  plugin-prefixed form is accepted and normalized, never rejected, so plugins written
  against the old docs keep working.
* **Plugin route auth:** authentication belongs to the route (`public: false` by
  default), not to the `/api/v1/*` prefix.
* **Field categories:** five canonical values enforced at manifest validation, runtime
  registration and the database; the picker additionally renders an "Outros" group so a
  future mismatch degrades to visible instead of invisible.
* **Theme engine:** Solid only; a `react` manifest is reported as incompatible instead
  of type-checking as valid.

---

## 10. Documentation review — README architecture diagrams (pre-PR)

Both `README.md` and `README.pt-BR.md` carry one Mermaid diagram each. Reviewed against
the current tree; the diagram described the pre-3.0 layout, so it did **not** represent
the system. Ten inaccuracies were found and corrected in both files:

| # | Diagram / section said | Reality |
|---|---|---|
| 1 | `Applications (apps/)` — api, admin, web, worker as separate apps | One process in `packages/cms` serves API + Admin + Web (host-aware); `--worker` runs jobs only |
| 2 | `admin — Astro + Solid` | Solid SPA built with Vite (`vite build src/admin`); no Astro anywhere |
| 3 | `themes/* — React / Solid SSR` | Solid only — a `react` theme fails with `THEME_ENGINE_UNSUPPORTED` |
| 4 | `worker — BullMQ consumers`, `Redis — cache + BullMQ` | pg-boss on PostgreSQL; Redis is optional cache/rate-limit |
| 5 | `packages/core`, `packages/auth`, `packages/plugin-sdk`, `packages/theme-sdk`, `packages/*-runtime`, `packages/validation`, `packages/ui`, `packages/api-client` | All merged into `packages/cms/src/{server,sdk,admin,cli}` |
| 6 | Edge `CoreLib -.-> OtherDb` with the node never defined | Dangling node; PostgreSQL is the only provider |
| 7 | `packages/cli/src/assets.ts` as the source of deploy artifacts + `bun scripts/sync-infrastructure.ts` | `infrastructure/**` is canonical; neither the file nor the script exists |
| 8 | Project structure tree with `apps/` and 14 packages | Real tree: `packages/{cms,create-okcms,test-utils}`, `infrastructure/`, `docker/`, `plugins/`, `themes/`, `tools/`, `scripts/` |
| 9 | `bun run --filter @oktis-works/api dev` | No such workspace; the app runs with `bun run dev` at the root |
| 10 | pt-BR install: `npm i -g @oktis-works/cms` + `npx @oktis-works/cms@latest init` | `@oktis-works/cms` publishes no `bin`; the unscoped `create-okcms` owns `okcms` (AGENTS §2.8) |

The diagrams now show the single process, the `server/modules` layer, the SDK contracts,
the two extension runtimes, pg-boss/Redis roles, the admin-bundle endpoint and the
operator tooling (`create-okcms` → `cli` → `infrastructure/`).

**Validation.** A structural check over both blocks reports 25 nodes / 25 edges, balanced
`subgraph`/`end`, and every edge resolving to a defined node (the old diagram had a
dangling `OtherDb`).

**Not verified:** the diagrams were not rendered to an image — no browser or Chrome is
available in this environment, so the visual result was not inspected.

---

## 11. Finding from the first CI run (PR #85)

The `Tests` job failed in its PostgreSQL acceptance step — not in the unit suite:

```
Migration failed: field_type_category_check - relation "field_type_extensions" does not exist
```

**Root cause (pre-existing, exposed by V033).** `ensureCoreSchema` stamps a fresh
database with `V025`, and `runMigrations` skips every `core_schema` migration at or below
that version because `packages/cms/src/server/db/schema/schema.sql` is supposed to be the
canonical snapshot of that state (`runner.ts:558`). The snapshot never declared
`field_type_extensions` — created by V013, extended by V017 — so the table did not exist
on a fresh install (plugin custom field types were unusable there) and V033, the first
migration to touch that table above the baseline, failed immediately. The gap was
invisible while every migration touching the table stayed below the baseline.

**Fix.**
1. `schema.sql` now declares `field_type_extensions` in its V013 + V017 shape, with the
   category `CHECK`, its plugin index and the `updated_at` trigger.
2. `scripts/check-schema-baseline.mjs` (wired into `audit:contracts`) fails when a core
   migration at or below the baseline creates a table the snapshot does not declare —
   the mechanical gate for this class of drift.
3. `postgres-acceptance.mjs` expectations move from `V032` to `V033`.

**Verification.** `postgres-acceptance.mjs` run against PostgreSQL 16 in Docker:
* fresh schema → `V033`, applying `field_type_category_check`;
* upgrade from V025 → `V033`, same migration applied;
* upgrade from V018 → still stops at V024 (`conflict_policy=block`), the documented
  pre-existing limitation, unchanged.
