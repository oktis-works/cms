# @oktis-works/cms

## 3.1.11

### Patch Changes

- Fix Admin login page styling and runtime config fallbacks
  
  - LoginPage now includes inline CSS for .login-page, .login-card,
    .login-form, .input, .btn, .btn-primary, .spinner and related classes
    that were missing from the compiled admin stylesheet, restoring the
    login page appearance.
  - BaseLayout injects meta tags at the START of <head> (not the end) and
    never injects empty values, fixing empty okcms-api-url / okcms-web-url.
  - runtimeConfig falls back to /api for the API URL and reads values from
    <meta> tags when env vars are unavailable, so the same tarball works
    for every operator.

## 3.1.10

### Patch Changes

- Fix Admin CSP and favicon so login page styles and assets load
  
  - Use dedicated admin CSP middleware for /admin/* routes instead of the
    global fixed CSP. The admin policy now allows https://fonts.googleapis.com
    in style-src so Google Fonts load, and https://fonts.gstatic.com in
    font-src. The API keeps its own restricted policy.
  - Serve the Admin's own favicon at /favicon.ico (separate from theme
    favicons), fixing the 404 on /favicon.ico.

## 3.1.9

### Patch Changes

- Fix Admin BaseLayout duplicate document structure and CSP for Google Fonts
  
  - BaseLayout no longer re-creates <html><head><body> inside <div id="app">;
    it injects <title>, <meta> and <link rel="icon"> into the existing document
    and sets lang/dir on the existing <html>. This eliminates the
    "Cannot read properties of null (reading 'appendChild')" crash on /admin/login.
  - CSP style-src now allows https://fonts.googleapis.com so the Google Fonts
    stylesheet is not blocked.

## 3.1.8

### Patch Changes

- Fix theme hydration crash (reading 'done')
  
  Initialize `globalThis._$HY` before theme hydration so the Solid runtime
  in `entry.js` does not throw `Cannot read properties of undefined
  (reading 'done')` when the hydration script is JSON-only.

## 3.1.7

### Patch Changes

- Fix Admin loading screen sticking and session guard redirect loop
  
  - Ensure the Admin router is always released even if API init fails, so the
    loading screen does not stick forever when accessing /admin without a session.
  - Make the session guard idempotent: it no longer redirects to /admin/login
    when already on the login page, preventing redirect loops.

## 3.1.6

### Patch Changes

- Keep every absolute Admin URL inside the `/admin` mount prefix.
  
  The SPA is served at `/admin/`, but raw browser navigations and plain `<a>`
  links still pointed at the site root: the session guard redirected to `/login`
  instead of `/admin/login`, and the public renderer answered those requests with
  404. A new `adminHref()` helper derives the mount prefix from the current URL
  (and stays a no-op when the SPA is served from the root), and every
  `window.location` navigation and absolute `href` in the Admin now uses it.
  
  This also restores `logo.svg`, `logo-horizontal.svg` and `favicon.svg` to the
  Admin build, which the layout referenced but the 3.x package no longer shipped.

## 3.1.5

### Patch Changes

- Serve the Admin SPA and compiled theme assets from the single process, and stop
  the dev wizard from looping after Ctrl+C.
  
  - **Admin:** `GET /admin` now serves the pre-built Vite bundle from
    `dist/admin` (redirect to `/admin/`, hashed assets with the JavaScript content
    type and immutable caching, SPA fallback for client routes). The route is
    registered before the API sub-app, so an Admin request no longer bootstraps the
    database and falls through to the web renderer with a 404. The Vite build uses
    `base: '/admin/'` and Solid Router mounts with the same base, so deep links
    such as `/admin/login` resolve; the redundant outer Router that left the page
    blank was removed.
  - **Themes:** `GET /themes/<theme>/<path>` serves the compiled artifacts through
    `resolveThemeAssetPath`, so the stylesheet and client entry emitted by the
    theme runtime are reachable in local development.
  - **Dev flow:** `okcms dev` prints the API, Admin and active-theme addresses
    before blocking on the apps (the old summary printed legacy `ADMIN_PORT` /
    `WEB_PORT` values that nothing listens on and was unreachable until Ctrl+C).
  - **Ctrl+C:** `okcms start` escalates from SIGTERM to SIGKILL and exits with the
    conventional 130/143 codes; the wizard treats an interrupted `dev` as a clean
    return to the menu and refuses to repaint a menu prompt on a dead TTY, which
    was the flashing error loop after Ctrl+C.

## 3.1.4

### Patch Changes

- Closes the admin / plugins / themes / API gaps found in the 3.1.4 audit.
  
  - **Admin:** `/plugins/*` renders the registered plugin menu page through
    `PluginPageHost` instead of the Dashboard, so plugin pages are reachable at all.
  - **Plugins:** both bundled plugins declare `compatibility.okcms: ^3.0.0` (they
    shipped `^1.0.0` and could not be installed or activated); a field type
    category outside the canonical set is now rejected by manifest validation, by
    `api.addFieldType()` and by a `CHECK` constraint on `field_type_extensions`.
  - **API:** routes declared `public: true` are reachable without a token (the
    plugin dispatcher is mounted ahead of the blanket `/api/v1/*` auth guard and
    falls through for paths it does not own); route paths declared as
    `/<plugin>/x` are normalized to the relative form the dispatcher matches;
    `GET /api/v1/hooks/catalog` is served.
  - **SDK:** `api.adminApi` is exposed as a deprecated alias of `api.admin`, the
    name the runtime always used and every document now teaches.
  - **Themes:** `ThemeBuildStatus` reports the Solid engine only — a `react`
    manifest is `incompatible` instead of silently accepted.
  - **CLI/CI:** `check:theme-compat` now validates `plugins/*` with real semver,
    field type categories and the workspace build step that produces each admin bundle.
  - **Database:** the canonical `schema.sql` snapshot now declares
    `field_type_extensions` (V013 + V017). Fresh databases stamp `V025` and skip the
    migrations at or below it, so the table never existed there and plugin field types
    were unusable; `scripts/check-schema-baseline.mjs` (part of `audit:contracts`) now
    fails when the snapshot lags a migration it claims to cover.

## 3.1.3

### Patch Changes

- Close the v3 parity gaps left after 3.1.2:
  
  - `GF-01`: `oembed` and `page_link` now render in the content editor instead of falling back to a plain text input. oEmbed uses an https-only allow-list of providers (YouTube, Vimeo, Dailymotion) and never embeds an arbitrary host; `page_link` uses the content picker and normalizes legacy id/URL values. The 35-type renderer matrix is data (`admin/src/components/content/fieldTypes.ts`) and is asserted by a unit test, so a new catalog type without a renderer decision fails CI.
  - Removed the unused 748-line `features/content/ContentFieldRenderer.tsx`; the content editor keeps a single renderer module.
  - `ioredis` and `redis` are no longer runtime dependencies: they are optional peers (dev-only for the monorepo). `createCacheWithRedisFallback` still falls back to the in-memory store with a warning when the driver is absent.
  - Added `bun run check:parity`, which runs the admin route, API client, locale, import-cycle and theme compatibility checks as one release gate, wired into CI and the AGENTS §16 sequence.

## 3.1.2

### Patch Changes

- Ship the default theme's build artifact in scaffolded projects.
  
  `readThemeFiles`, `copy-theme-assets` and the embedded theme generator still
  dropped everything under `themes/default/dist` except `theme.css`, so a fresh
  `okcms init` produced a project whose first `db:migrate` failed with
  `dist/theme-build.json is missing`. All three now carry the whole `dist/`
  directory (`theme-build.json` and `.versions/<buildId>/`).

## 3.1.1

### Patch Changes

- Fix a fresh `okcms init` project so it can migrate, start, and serve the admin.
  
  - The default theme is now actually Solid (manifest, templates, server and
    client entries) and rebuilt as a Solid artifact; the previous artifact was a
    React build that the 3.x runtime rejects.
  - Themes declare `@oktis-works/cms` (the SDK `./sdk/theme` export) instead of
    the removed `@oktis-works/theme-sdk`; the builder validated a subpath as a
    package name, which `bun install` cannot resolve.
  - The packaged theme ships its whole `dist/` (including `theme-build.json` and
    `.versions/<buildId>/`), so the first `db:migrate` synchronizes the theme.
  - `okcms start` spawns `dist/server/main.js` rather than the package `main`
    (the CLI), which previously printed the help and exited.
  - The pg-boss worker creates its queues before registering workers/schedules;
    missing queues made every boot crash with `PGBOSS_QUEUE_NOT_FOUND` and a
    schedule foreign-key violation.

## 3.1.0

### Minor Changes

- Remove the `@oktis-works/validation` compatibility shim (D-11, F8).
  
  The shim was introduced in 3.0.0 so external plugins and themes had a migration
  window. From 3.1.0 the package leaves the repository and the publish matrix;
  imports resolve from `@oktis-works/cms/sdk/validation` (or
  `@oktis-works/cms/sdk/validation/<module>` for the former subpaths). The last
  published shim (`3.0.2`) stays installable and deprecated — nothing is
  unpublished and no new shim version is cut.

## 3.0.1

### Patch Changes

- Version numbering correction and shim packaging fix.

  - `@oktis-works/cms` returns to the single 3.x version line: the package
    version IS the CMS version, so `CMS_VERSION`, the root anchor and the
    README title are one number again. `4.0.0` stays published and is
    deprecated; the next 4.x release starts at `4.0.1`.
  - The root build now compiles `packages/validation`, whose `build` script
    pointed at a missing `tsconfig.build.json` — shim `3.0.1` was published
    without `dist/`.
  - `create-okcms` depends on `@oktis-works/cms ^3.0.0` instead of `^4.0.0`.

## 4.0.0

### Major Changes

- # OkCMS v3.0.0 Release
  
  ## Major Changes (@oktis-works/cms)
  
  - **Package consolidation:** 19 packages collapsed into `@oktis-works/cms` + `create-okcms`
  - **Server unification:** Single Hono app serves API + Web + Admin + Jobs (pg-boss)
  - **Admin SPA:** Astro → SolidJS (29 routes, zero Astro imports)
  - **Theme engine:** React → Solid-only (render.engine must be "solid")
  - **Job queue:** BullMQ → pg-boss (PostgreSQL-based, Redis optional)
  - **Redis:** Optional with in-memory fallback (multi-instance requires Redis adapter)
  - **Infrastructure:** Files-based (copied from `infrastructure/`), no more `assets.ts`
  - **CLI:** Deduped prompts, removed `mysql2`, regenerated app versions
  
  ## Breaking Changes
  
  - All `@oktis-works/*` deep imports replaced with `@oktis-works/cms` subpath exports
  - `@oktis-works/validation` kept as compatibility shim (deprecated in 3.0.1, removed in 3.1.0)
  - 16 artifacts deprecated (no new versions)
  - `create-okcms` stays on 1.x line (unscoped, owns `okcms` binary)
  - Themes must be Solid-only (`render.engine: "solid"`)
  - React themes fail with `THEME_ENGINE_UNSUPPORTED`
  
  ## Patch Changes (create-okcms)
  
  - Scaffold uses infrastructure files from `infrastructure/`
  - Updated app version ranges for `@oktis-works/cms@3.0.0` and `create-okcms@1.x`
  - Fixed `create-okcms` devDependency range to use wrapper's own version
  
  ## Migration
  
  See [Migration Guide](../docs/migration-guide-v3.md) for full details.
