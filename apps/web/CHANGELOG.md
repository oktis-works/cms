# @oktis-works/web

## 1.0.18

### Patch Changes

- fix: resolve wizard Ctrl+C raw mode error and theme assets 404
  
  ### @oktis-works/cms (packages/cli)
  - **wizard-run.ts**: Disable stdin raw mode after child process exits to prevent
    `setRawMode failed with errno: 5` when wizard resumes after Ctrl+C interrupts
    a long-running command (dev, start, init, etc.)
  - **theme-dev.ts**: Verify theme source files exist before starting watcher; check
    build manifest and assets after initial build; log warnings if assets are missing
  
  ### @oktis-works/web (apps/web)
  - **index.ts**: Fix double `dist/` prefix in `declaredBuildAsset` check that caused
    theme assets (theme.css, entry.js, client bundles) to return 404. The build
    manifest entries already include the `dist/` prefix, but the check was
    prepending another `dist/`, making it `dist/dist/.versions/...` which never
    matched.

## 1.0.18

### Patch Changes

- Fix theme assets 404: remove double `dist/` prefix in `declaredBuildAsset` check
  that caused theme assets (theme.css, entry.js, client bundles) to return 404.
  The build manifest entries already include the `dist/` prefix, but the check
  was prepending another `dist/`, making it `dist/dist/.versions/...` which
  never matched.

## 1.0.17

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
  - @oktis-works/theme-runtime@1.0.16
  - @oktis-works/theme-sdk@1.0.16

## 1.0.16

### Patch Changes

- Updated dependencies
  - @oktis-works/validation@1.0.14
  - @oktis-works/core@1.0.22
  - @oktis-works/theme-runtime@1.0.15
  - @oktis-works/theme-sdk@1.0.15

## 1.0.15

### Patch Changes

- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @oktis-works/core@1.0.21
  - @oktis-works/theme-runtime@1.0.14
  - @oktis-works/validation@1.0.13
  - @oktis-works/theme-sdk@1.0.14

## 1.0.14

### Patch Changes

- Updated dependencies
  - @oktis-works/validation@1.0.12
  - @oktis-works/core@1.0.20
  - @oktis-works/theme-runtime@1.0.13
  - @oktis-works/theme-sdk@1.0.13

## 1.0.13

### Patch Changes

- Updated dependencies
  - @oktis-works/validation@1.0.11
  - @oktis-works/core@1.0.18
  - @oktis-works/theme-runtime@1.0.12
  - @oktis-works/theme-sdk@1.0.12

## 1.0.12

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @oktis-works/database@1.0.4
  - @oktis-works/validation@1.0.10
  - @oktis-works/core@1.0.17
  - @oktis-works/theme-runtime@1.0.11
  - @oktis-works/theme-sdk@1.0.11

## 1.0.11

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @oktis-works/config@3.1.0
  - @oktis-works/validation@1.0.9
  - @oktis-works/core@1.0.16
  - @oktis-works/theme-runtime@1.0.10
  - @oktis-works/theme-sdk@1.0.10

## 1.0.10

### Patch Changes

- Use the shared config instance for the database bootstrap fallback, keeping token verification consistent across processes.
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @oktis-works/config@3.0.0
  - @oktis-works/core@1.0.15
  - @oktis-works/validation@1.0.8
  - @oktis-works/database@1.0.3
  - @oktis-works/theme-runtime@1.0.9
  - @oktis-works/theme-sdk@1.0.9

## 1.0.9

### Patch Changes

- Updated dependencies
  - @oktis-works/validation@1.0.7
  - @oktis-works/core@1.0.14
  - @oktis-works/theme-runtime@1.0.8
  - @oktis-works/theme-sdk@1.0.8

## 1.0.8

### Patch Changes

- Updated dependencies
  - @oktis-works/validation@1.0.6
  - @oktis-works/core@1.0.12
  - @oktis-works/theme-runtime@1.0.7
  - @oktis-works/theme-sdk@1.0.7

## 1.0.7

### Patch Changes

- Updated dependencies
  - @oktis-works/validation@1.0.5
  - @oktis-works/core@1.0.10
  - @oktis-works/theme-runtime@1.0.6
  - @oktis-works/theme-sdk@1.0.6

## 1.0.6

### Patch Changes

- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @oktis-works/config@2.0.0
  - @oktis-works/core@1.0.9
  - @oktis-works/database@1.0.0
  - @oktis-works/validation@1.0.4
  - @oktis-works/theme-runtime@1.0.5
  - @oktis-works/theme-sdk@1.0.5

## 1.0.5

### Patch Changes

- Updated dependencies [6d252fa]
  - @oktis-works/validation@1.0.3
  - @oktis-works/core@1.0.7
  - @oktis-works/theme-runtime@1.0.4
  - @oktis-works/theme-sdk@1.0.4

## 1.0.4

### Patch Changes

- fix(release): apply gap corrections for v1.0.4 — remove duplicate test files (`.js` in favor of `.ts`), remove duplicate API route files (`index.js` in favor of `index.ts`), consolidate Vitest config to `vitest.config.ts`, migrate ESLint to Oxlint, remove tag-based publish trigger (publish only via PR merge to main), and align AGENTS.md with the PR-driven release flow.
- Updated dependencies
  - @oktis-works/validation@1.0.2
  - @oktis-works/types@1.0.3
  - @oktis-works/config@1.0.2
  - @oktis-works/database@0.16.10
  - @oktis-works/plugin-runtime@0.8.6
  - @oktis-works/theme-sdk@1.0.3
  - @oktis-works/theme-runtime@1.0.3
  - @oktis-works/core@1.0.4

## 1.0.3

### Patch Changes

- Fix tenant context propagation, typed settings visibility, theme manifest reconciliation, preview security, timezone-aware rendering, and SEO/feed output across the API, Admin, core, database, theme SDK, types, and web packages.
- Updated dependencies
  - @oktis-works/core@1.0.3
  - @oktis-works/database@0.16.9
  - @oktis-works/theme-sdk@1.0.2
  - @oktis-works/types@1.0.2
  - @oktis-works/theme-runtime@1.0.2

## 1.0.2

### Patch Changes

- fix: harden tenant settings, provider-neutral public rendering, theme hydration, and release configuration workflows
- Updated dependencies
  - @oktis-works/core@1.0.2
  - @oktis-works/database@0.16.8

## 1.0.1

### Patch Changes

- Updated dependencies
  - @oktis-works/config@1.0.1
  - @oktis-works/core@1.0.1
  - @oktis-works/database@0.16.7
  - @oktis-works/plugin-runtime@0.8.5
  - @oktis-works/theme-runtime@1.0.1
  - @oktis-works/theme-sdk@1.0.1
  - @oktis-works/types@1.0.1
  - @oktis-works/validation@1.0.1

## 1.0.0

### Major Changes

- Replace legacy theme rendering with isolated React/Solid theme artifacts and a request-scoped Theme SDK bridge. Remove string templates, legacy theme migrations, implicit framework resolution, and public CMS signature output.

### Patch Changes

- Updated dependencies
  - @oktis-works/config@1.0.0
  - @oktis-works/core@1.0.0
  - @oktis-works/theme-runtime@1.0.0
  - @oktis-works/theme-sdk@1.0.0
  - @oktis-works/types@1.0.0
  - @oktis-works/validation@1.0.0
  - @oktis-works/database@0.16.6
  - @oktis-works/plugin-runtime@0.8.4

## 0.17.2

### Patch Changes

- Complete the tenant-scoped theme system correction, including secure preview, validated inheritance, atomic compiled artifacts, provider compatibility, and public rendering hardening.
- Updated dependencies
  - @oktis-works/config@0.7.4
  - @oktis-works/core@0.20.2
  - @oktis-works/database@0.16.5
  - @oktis-works/theme-runtime@0.14.2
  - @oktis-works/theme-sdk@0.10.2
  - @oktis-works/types@0.11.2
  - @oktis-works/validation@0.9.2

## 0.17.1

### Patch Changes

- Updated dependencies
  - @oktis-works/config@0.7.3
  - @oktis-works/core@0.20.1
  - @oktis-works/database@0.16.4
  - @oktis-works/plugin-runtime@0.8.3
  - @oktis-works/theme-runtime@0.14.1
  - @oktis-works/theme-sdk@0.10.1
  - @oktis-works/types@0.11.1
  - @oktis-works/validation@0.9.1

## 0.17.0

### Minor Changes

- Complete the compiled-theme addenda.

  Expose engine/build status in the Admin Themes screen, add hydration payloads
  and client-asset validation, cache artifacts by mtime, cover the React/Solid
  route matrix and golden template HTML, and start theme watchers in the
  monorepo `bun run dev`.

### Patch Changes

- Updated dependencies
  - @oktis-works/theme-sdk@0.10.0
  - @oktis-works/theme-runtime@0.14.0
  - @oktis-works/core@0.20.0

## 0.16.0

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
  - @oktis-works/theme-sdk@0.9.0
  - @oktis-works/theme-runtime@0.13.0
  - @oktis-works/core@0.19.0
  - @oktis-works/config@0.7.2
  - @oktis-works/database@0.16.3
  - @oktis-works/plugin-runtime@0.8.2

## 0.15.0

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
  - @oktis-works/core@0.18.0
  - @oktis-works/database@0.16.1
  - @oktis-works/plugin-runtime@0.8.1

## 0.14.0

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
  - @oktis-works/core@0.17.0
  - @oktis-works/database@0.16.0

## 0.13.5

### Patch Changes

- Updated dependencies
  - @oktis-works/config@0.6.6
  - @oktis-works/core@0.16.0
  - @oktis-works/database@0.15.0
  - @oktis-works/plugin-runtime@0.8.0
  - @oktis-works/theme-runtime@0.12.0
  - @oktis-works/theme-sdk@0.8.0
  - @oktis-works/types@0.10.0
  - @oktis-works/validation@0.8.2

## 0.13.4

### Patch Changes

- Fix `Database connection not initialized` when running the web app outside a workspace install (e.g. via `bunx`). The web process now guarantees its own database connection is initialized before serving requests, instead of relying on the copy created by core's bootstrap which may be a different nested module instance.

## 0.13.3

### Patch Changes

- Fix theme styling: add data-theme attribute to HTML

  The default theme's CSS uses `[data-theme="default"]` scoped selectors, but
  the rendered HTML never included the `data-theme` attribute, so no styles
  were applied and the site appeared unstyled.

  `wrapDocument` now sets `data-theme` on the `<html>` element using the
  active theme name, so all theme CSS selectors match and the site renders
  with its intended design.

## 0.13.2

### Patch Changes

- Fix theme styling: add data-theme attribute to HTML

  The default theme's CSS uses `[data-theme="default"]` scoped selectors, but
  the rendered HTML never included the `data-theme` attribute, so no styles
  were applied and the site appeared unstyled (broken layout, no colors,
  no spacing).

  `wrapDocument` now sets `data-theme` on the `<html>` element using the
  active theme name, so all theme CSS selectors match and the site renders
  with its intended design.

## 0.13.1

### Patch Changes

- Complete the provider-aware migration lifecycle, CLI database workflows, generated MySQL and MariaDB assets, audit safeguards, and GPL-2.0-or-later licensing metadata.
- Updated dependencies
  - @oktis-works/config@0.6.5
  - @oktis-works/core@0.15.1
  - @oktis-works/database@0.14.3
  - @oktis-works/plugin-runtime@0.7.3
  - @oktis-works/theme-runtime@0.11.1
  - @oktis-works/theme-sdk@0.7.1
  - @oktis-works/types@0.9.4
  - @oktis-works/validation@0.8.1

## 0.13.0

### Minor Changes

- Unify standard and custom content fields across definitions, persistence, editing, validation, and theme delivery.

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.15.0
  - @oktis-works/database@0.14.2
  - @oktis-works/theme-runtime@0.11.0
  - @oktis-works/theme-sdk@0.7.0
  - @oktis-works/validation@0.8.0
  - @oktis-works/plugin-runtime@0.7.2
  - @oktis-works/types@0.9.3

## 0.12.5

### Patch Changes

- Harden plugin registration, permissions, tenancy, lifecycle reconciliation, admin extension loading, and public rendering.
- Updated dependencies
  - @oktis-works/plugin-runtime@0.7.1
  - @oktis-works/types@0.9.2
  - @oktis-works/core@0.14.2
  - @oktis-works/theme-sdk@0.6.2

## 0.12.4

### Patch Changes

- Harden theme data typing and make the blue-green volume flag assertion deterministic in CI.

## 0.12.3

### Patch Changes

- Fix theme lifecycle, preview, rendering, security, tenant scoping, configuration validation, SDK contracts, pagination, and runtime inheritance behavior.
- Updated dependencies
  - @oktis-works/core@0.14.1
  - @oktis-works/database@0.14.1
  - @oktis-works/theme-runtime@0.10.1
  - @oktis-works/theme-sdk@0.6.1
  - @oktis-works/types@0.9.1

## 0.12.2

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.14.0

## 0.12.1

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.13.0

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

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.12.0

## 0.11.2

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.14.0
  - @oktis-works/core@0.11.5

## 0.11.1

### Patch Changes

- Updated dependencies
  - @oktis-works/theme-runtime@0.10.0

## 0.11.0

### Minor Changes

- Fetch posts for the static front page and listing pages

  The catch-all renderer now fetches recent items for the static front page
  (`isFrontPage`) the same way it already did for `page_for_posts`, so theme
  sections like "Latest posts" render real content on the configured homepage.
  Listing pages (front page and page-for-posts) always list posts; plain
  archives keep listing their own content type and the unconfigured home keeps
  listing everything published.

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @oktis-works/database@0.13.0
  - @oktis-works/theme-runtime@0.9.0
  - @oktis-works/core@0.11.3

## 0.10.6

### Patch Changes

- Normalize content body before theme rendering

  `createContentLookup().findByPath/findById` now normalize the `body` column
  through a defensive `normalizeBody` helper: when the column holds the JSON
  text as a string (legacy double-encoded rows), it is parsed into the fields
  object; invalid JSON degrades to an empty body instead of breaking the
  render. Fixes themes receiving `content.html`/`content.content` as undefined
  and rendering pages with an empty `entry__body`.
- Updated dependencies
- Updated dependencies
  - @oktis-works/database@0.12.1
  - @oktis-works/theme-runtime@0.8.1
  - @oktis-works/core@0.11.2

## 0.10.5

### Patch Changes

- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @oktis-works/core@0.11.0
  - @oktis-works/database@0.12.0
  - @oktis-works/theme-runtime@0.8.0

## 0.10.4

### Patch Changes

- Updated dependencies [641e556]
  - @oktis-works/database@0.11.0
  - @oktis-works/core@0.10.3

## 0.10.3

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.10.0
  - @oktis-works/database@0.10.0

## 0.10.2

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.9.0
  - @oktis-works/database@0.9.0
  - @oktis-works/theme-runtime@0.7.0

## 0.10.1

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.8.0

## 0.10.0

### Minor Changes

- 12d1963: Apply theme:before:render and theme:after:render on the public render path (parity E5): plugins can compile editor documents into HTML at render time (context: template, contentType, slug, activeTheme, settings, contentRow) and post-process the final document.

### Patch Changes

- Updated dependencies [12d1963]
- Updated dependencies [12d1963]
- Updated dependencies [12d1963]
- Updated dependencies [12d1963]
- Updated dependencies
  - @oktis-works/core@0.7.0
  - @oktis-works/plugin-runtime@0.7.0
  - @oktis-works/types@0.9.0
  - @oktis-works/validation@0.7.0
  - @oktis-works/database@0.8.0
  - @oktis-works/config@0.6.4
  - @oktis-works/theme-runtime@0.6.4

## 0.9.4

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.6.0
  - @oktis-works/plugin-runtime@0.6.0
  - @oktis-works/types@0.8.0
  - @oktis-works/config@0.6.3
  - @oktis-works/database@0.7.1
  - @oktis-works/theme-runtime@0.6.3

## 0.9.3

### Patch Changes

- Updated dependencies
  - @oktis-works/types@0.7.0
  - @oktis-works/database@0.7.0
  - @oktis-works/config@0.6.2
  - @oktis-works/core@0.5.15
  - @oktis-works/plugin-runtime@0.5.10
  - @oktis-works/theme-runtime@0.6.2

## 0.9.2

### Patch Changes

- Updated dependencies
  - @oktis-works/types@0.6.0
  - @oktis-works/database@0.6.0
  - @oktis-works/config@0.6.1
  - @oktis-works/core@0.5.14
  - @oktis-works/plugin-runtime@0.5.9
  - @oktis-works/theme-runtime@0.6.1

## 0.9.1

### Patch Changes

- Updated dependencies [3da0733]
  - @oktis-works/config@0.6.0
  - @oktis-works/core@0.5.13
  - @oktis-works/database@0.5.8

## 0.9.0

### Minor Changes

- feat(web): assinatura do produto no site público — `<meta name="generator">` + `X-Powered-By`

  O site público agora se identifica explicitamente como OkCMS (padrão de
  mercado: WordPress/Ghost/Hugo emitem o mesmo meta) — é o que permite que
  detectores (Wappalyzer, BuiltWith, Netcraft) reconheçam um site feito com
  OkCMS de forma determinística, em vez de heurística.

  - `wrapDocument` injeta `<meta name="generator" content="OkCMS <CMS_VERSION>">`
    em todo documento gerado (fonte única: o símbolo, sem literal).
  - Middleware emite `X-Powered-By: OkCMS/<CMS_VERSION>` em toda resposta —
    cobre até temas full-control, que são donos do próprio `<head>` e não
    recebem o meta (contrato documentado no guia de temas).
  - `apps/web` passa a depender de `@oktis-works/validation` para ler o símbolo.

### Patch Changes

- Updated dependencies
  - @oktis-works/validation@0.6.0
  - @oktis-works/core@0.5.11
  - @oktis-works/plugin-runtime@0.5.8
  - @oktis-works/types@0.5.6

## 0.8.0

### Minor Changes

- refactor(themes): descoberta de templates do projeto unificada no theme-runtime

  O `apps/web` reimplementava a cadeia de templates (tema ativo → `_shared` →
  `default`) e a leitura de arquivo em `rendering.ts`, duplicando a lógica já
  testada do pacote — duas fontes de verdade para a mesma regra (risco de drift).

  Agora `createProjectTemplateResolver` vive no `@oktis-works/theme-runtime` e é
  a fonte única: saneamento do nome de tema, guard contra `..`/path absoluto e a
  cadeia de fallback. O app web consome via `createTemplateChecker`/
  `loadTemplateSource` (adapters finos, mesma API pública de antes).

  Bônus de segurança: templates com nome hostil (`../fora`, `/etc/passwd`) são
  negados pelo guard do pacote em vez de cair em `join()` cru.

### Patch Changes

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
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @oktis-works/core@0.5.10
  - @oktis-works/plugin-runtime@0.5.7
  - @oktis-works/theme-runtime@0.6.0
  - @oktis-works/theme-sdk@0.6.0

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
  - @oktis-works/theme-runtime@0.5.6

## 0.7.0

### Minor Changes

- Bump to 0.8.0 for monorepo sync with CLI 0.8.0 (DB engine selection + container control).

## 0.6.0

### Minor Changes

- Bump to 0.7.0 for monorepo sync with CLI 0.7.0 (interactive wizard release).

## 0.5.5

### Patch Changes

- Updated dependencies []:
  - @oktis-works/config@0.5.5
  - @oktis-works/core@0.5.5
  - @oktis-works/database@0.5.5
  - @oktis-works/plugin-runtime@0.5.5
  - @oktis-works/theme-runtime@0.5.5
  - @oktis-works/theme-sdk@0.5.5
  - @oktis-works/types@0.5.5
