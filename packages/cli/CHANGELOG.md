# @oktis-works/cms

## 2.3.1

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

## 2.3.1

### Patch Changes

- Fix wizard Ctrl+C raw mode error: disable stdin raw mode after child process
  exits to prevent `setRawMode failed with errno: 5` when wizard resumes after
  interrupting a long-running command (dev, start, init, etc.)
- Improve theme dev watcher: verify theme source files exist before starting
  watcher; check build manifest and assets after initial build; log warnings if
  assets are missing

## 2.3.0

### Minor Changes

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

### Patch Changes

- Updated dependencies
  - @oktis-works/config@3.1.2
  - @oktis-works/validation@1.0.15
  - @oktis-works/core@1.0.23
  - @oktis-works/theme-builder@1.0.18
  - @oktis-works/theme-runtime@1.0.16

## 2.2.10

### Patch Changes

- Updated dependencies
  - @oktis-works/validation@1.0.14
  - @oktis-works/core@1.0.22
  - @oktis-works/theme-builder@1.0.17
  - @oktis-works/theme-runtime@1.0.15

## 2.2.9

### Patch Changes

- Fix `okcms dev` port detection to recognize project's own containers
  
  Previously, `okcms dev` would detect that postgres/redis ports (5432/6379) were "in use" and automatically switch to alternative ports (5433/6380), even when those ports were being used by the project's own docker compose containers. This caused:
  1. Unnecessary port changes in `.env` (DB_PORT, REDIS_PORT)
  2. Automatic injection of `DATABASE_URL` into `.env` when it wasn't originally defined
  3. Confusion when re-running `okcms dev` after `okcms start`
  
  The fix modifies `isPortAvailable()` in `packages/cli/src/dev.ts` to check if a port is being used by the project's own infra compose project (`okcms`). If the port is used by our own containers, it's considered "available" (since it's already our infrastructure), preventing unnecessary port changes and DATABASE_URL injection.
  
  This ensures that re-running `okcms dev` after `okcms start` (or vice versa) correctly reuses the existing infrastructure without modifying the `.env` file.

## 2.2.8

### Patch Changes

- Run `seedDefaultFieldGroups` on every `prepareDb` path (db:migrate, dev, seed) so fresh installs get core-fields-post and core-fields-page groups with title, slug, content, excerpt, etc.
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @oktis-works/core@1.0.21
  - @oktis-works/theme-runtime@1.0.14
  - @oktis-works/validation@1.0.13
  - @oktis-works/theme-builder@1.0.16

## 2.2.7

### Patch Changes

- Ensure `dist/index.js` is executable in the CLI build.
  
  Added `chmod +x dist/index.js` to the `build` and `prepack` scripts of
  `@oktis-works/cms` so the `okcms` bin entry point is executable after
  installation. Without this, `bunx @oktis-works/cms db:migrate` (and other
  CLI commands) fail with "is not executable" in CI.

## 2.2.6

### Patch Changes

- Add `okcms` bin entry to package.json.
  
  The `@oktis-works/cms` package had no `bin` field, so `bunx @oktis-works/cms`
  could not resolve an executable (e.g. `bunx @oktis-works/cms db:migrate`).
  Added `"okcms": "./dist/index.js"` so the CLI entry point is exposed as the
  `okcms` binary when the package is installed.

## 2.2.5

### Patch Changes

- Updated dependencies
  - @oktis-works/validation@1.0.12
  - @oktis-works/core@1.0.20
  - @oktis-works/theme-builder@1.0.15
  - @oktis-works/theme-runtime@1.0.13

## 2.2.4

### Patch Changes

- Require absolute public origins in production deploy.
  
  `okcms deploy` now refuses to start in production when `PUBLIC_WEB_URL` or
  `PUBLIC_API_URL` are missing or not absolute `http(s)` URLs. `okcms doctor`
  marks `public-web-url` as required in production (informational in
  development). Reuses the single cryptographic JWT validation from
  `@oktis-works/config`.
- Updated dependencies
  - @oktis-works/config@3.1.1
  - @oktis-works/core@1.0.19

## 2.2.3

### Patch Changes

- Configure `PUBLIC_WEB_URL` in scaffolded projects and diagnose it in `okcms doctor`
  
  The generated `.env` skipped `PUBLIC_WEB_URL`, so a fresh project had no web origin for theme previews. It is now written with a working development default and documented in `.env.example`; `okcms doctor` reports a missing or non-absolute value because the browser would resolve previews against the Admin origin.
- Updated dependencies
  - @oktis-works/validation@1.0.11
  - @oktis-works/core@1.0.18
  - @oktis-works/theme-builder@1.0.14
  - @oktis-works/theme-runtime@1.0.12

## 2.2.2

### Patch Changes

- Publish the CLI as 2.2.2, the next available product release version, together with the database transaction and Admin CSP fixes.

## 2.2.1

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @oktis-works/database@1.0.4
  - @oktis-works/validation@1.0.10
  - @oktis-works/core@1.0.17
  - @oktis-works/theme-builder@1.0.13
  - @oktis-works/theme-runtime@1.0.11

## 2.2.0

### Minor Changes

- Generate vite.config.ts with @/plugins alias in scaffolded projects so plugin admin components resolve. Generate .env.example from ENV_FIELDS catalog as single source of truth. Add AUTH_COOKIE_DOMAIN and ADMIN_API_PROXY_TARGET to env schema. Add CI range validation gate (scripts/validate-app-ranges.mjs). Add theme build watcher to okcms start.

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @oktis-works/config@3.1.0
  - @oktis-works/validation@1.0.9
  - @oktis-works/core@1.0.16
  - @oktis-works/theme-builder@1.0.12
  - @oktis-works/theme-runtime@1.0.10

## 2.1.0

### Minor Changes

- Provision JWT_KEYS instead of JWT_SECRET everywhere: `okcms init` writes an RS256 key pair into the new `.env`, `okcms dev` and the guided `okcms config`/`.env` flows generate one when missing or invalid, and docs/checklists reference JWT_KEYS.

### Patch Changes

- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @oktis-works/auth@1.0.1
  - @oktis-works/config@3.0.0
  - @oktis-works/core@1.0.15
  - @oktis-works/validation@1.0.8
  - @oktis-works/database@1.0.3
  - @oktis-works/theme-builder@1.0.11
  - @oktis-works/theme-runtime@1.0.9

## 2.0.7

### Patch Changes

- Fix `okcms init` writing an unsatisfiable `create-okcms` devDependency range.
  
  The scaffold anchored the unscoped `create-okcms` wrapper (1.x line) on the
  CMS product version (2.x line), producing `>=2.0.0 <3.0.0`. That range does not
  exist on npm, so `bun install` / `npm install` aborted with `ETARGET`/`404`,
  `node_modules/.bin/okcms` was never linked, and every scaffolded project failed
  with `okcms: command not found` (for example on `bun run menu`).
  
  `resolveAppRanges()` now resolves `create-okcms` independently, anchored on the
  wrapper's own published version, and `app-versions` carries a `create-okcms`
  fallback entry generated from `packages/create-okcms/package.json`. A regression
  test asserts the wrapper range never matches the product range. Existing broken
  projects can be repaired with `bun add -D create-okcms`.
- Updated dependencies
  - @oktis-works/validation@1.0.7
  - @oktis-works/core@1.0.14
  - @oktis-works/theme-builder@1.0.10
  - @oktis-works/theme-runtime@1.0.8

## 2.0.6

### Patch Changes

- Re-publish @oktis-works/cms@2.0.6 with scaffold fix for create-okcms devDependency
  
  - Scaffold now generates projects with create-okcms devDependency (not @oktis-works/cms)
  - The okcms binary comes from create-okcms package
  - Previous 2.0.5 publish had old scaffold code

## 2.0.5

### Patch Changes

- Add explicit seed command and remove auto demo content seeding
  
  - db-prepare.ts: removed automatic seedDemoContent call from prepareDb (demo content now only via explicit `okcms seed --demo --email`)
  - commands.ts: added new `seed` command with --demo and --email options
  - Prevents unwanted admin@local user creation; user must explicitly seed demo content
- fdcba39: Fix docker container name duplication in applyDockerProjectSuffix
  
  - The regex for 'name:' replacement was matching inside container_name fields
  - Added multiline (^$) anchors to only match project-level name: and -p at line start
  - Prevents double-suffix like okcms-portfolio-portfolio-postgres
- Updated dependencies
  - @oktis-works/database@1.0.2
  - @oktis-works/core@1.0.13

## 2.0.4

### Patch Changes

- 125d358: Allow unscoped package names in publish-readiness tests so the `create-okcms`
  wrapper can be published without the `@oktis-works/` scope
- 6f8e2ff: Add theme compatibility CI validator and sync default theme to v2.0.0
  
  - Sync themes/default/theme.json compatibility to ^2.0.0 (was ^1.0.0)
  - Add scripts/check-theme-compatibility.mjs validator
  - Add check:theme-compat script and CI job step
  - Prevents "Theme synchronization failed: theme requires OkCMS ^1.0.0, but current version is 2.0.2"

## 2.0.3

### Patch Changes

- Updated dependencies
  - @oktis-works/validation@1.0.6
  - @oktis-works/core@1.0.12
  - @oktis-works/theme-builder@1.0.9
  - @oktis-works/theme-runtime@1.0.7

## 2.0.2

### Patch Changes

- Updated dependencies
  - @oktis-works/database@1.0.1
  - @oktis-works/core@1.0.11

## 2.0.1

### Patch Changes

- Updated dependencies
  - @oktis-works/validation@1.0.5
  - @oktis-works/core@1.0.10
  - @oktis-works/theme-builder@1.0.8
  - @oktis-works/theme-runtime@1.0.6

## 2.0.0

### Major Changes

- Remove MySQL and MariaDB provider selection from the CLI. PostgreSQL is now the only supported database.
  
  Changes:
  - Removed --db-engine mysql/mariadb choices from `okcms dev`, `okcms init`, `okcms config`
  - Removed MySQL/MariaDB from DB_ENGINE wizard select
  - Removed MySQL/MariaDB compose blocks from generated infrastructure assets
  - Removed mysqldump/mariadb-dump support from db:dump/db:restore
  - Simplified waitForDatabaseReady() to PostgreSQL (pg_isready) only
  - Removed DATABASE_URL precedence warning for non-Postgres protocols
  - Updated env-schema.ts DB_ENGINE options to postgres only
  - Removed MySQL/MariaDB from generated scaffold documentation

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
  - @oktis-works/theme-builder@1.0.7
  - @oktis-works/theme-runtime@1.0.5

## 1.1.0

### Minor Changes

- Normalize email (lowercase + trim) in createUserAccount and CLI prompts. Add userExistsByEmail and resetUserPassword to DevHooks. okcms dev now asks which email to use when users exist, offers password reset for existing --email, and generates JWT_SECRET / AUTH_COOKIE_DOMAIN automatically when missing. Add --force-env flag to overwrite existing .env keys. Warn when DATABASE_URL has precedence over DB_*. Apply project name suffix to Docker container/volume/network names in compose templates. Add dockerProjectSuffix and applyDockerProjectSuffix helpers.

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @oktis-works/auth@0.9.8
  - @oktis-works/database@0.16.13
  - @oktis-works/core@1.0.8

## 1.0.10

### Patch Changes

- Fix `okcms dev` and `okcms theme:build` failing on scaffolded projects with `Tsconfig not found`: the default theme `tsconfig.json` extended the monorepo root config (`../../tsconfig.json`), which does not exist outside the repository, and Vite 8 (rolldown) aborts the build when a tsconfig `extends` target is missing. The default theme config is now self-contained, and the builder repairs a dangling relative `extends` in themes created by older releases instead of failing the build.
- Updated dependencies
  - @oktis-works/theme-builder@1.0.6

## 1.0.9

### Patch Changes

- Updated dependencies [6d252fa]
  - @oktis-works/validation@1.0.3
  - @oktis-works/core@1.0.7
  - @oktis-works/theme-builder@1.0.5
  - @oktis-works/theme-runtime@1.0.4

## 1.0.8

### Patch Changes

- Make the default theme self-contained for fresh projects by installing it as a workspace, exposing a local build script, preserving its stable stylesheet output, and building compiled themes before development synchronization.
- Updated dependencies
  - @oktis-works/theme-builder@1.0.4

## 1.0.7

### Patch Changes

- Restore declared default-theme style assets during project scaffolding when a published theme directory is incomplete.

## 1.0.6

### Patch Changes

- Keep the bundled MySQL and MariaDB settings migration compatible with their supported DDL syntax while preserving migration-before-seed development setup.
- Updated dependencies
  - @oktis-works/database@0.16.12
  - @oktis-works/core@1.0.6

## 1.0.5

### Patch Changes

- Run database migrations before development seeding and theme synchronization so existing projects receive required schema columns before setup queries execute.
- Fix fresh and existing database initialization across PostgreSQL, MySQL, and MariaDB by including settings visibility and content GMT timestamps in the canonical baselines. Repair visibility during bootstrap and make the settings contract migration idempotent when the baseline already contains that column.
- Updated dependencies
  - @oktis-works/database@0.16.11
  - @oktis-works/core@1.0.5

## 1.0.4

### Patch Changes

- fix(release): apply gap corrections for v1.0.4 — remove duplicate test files (`.js` in favor of `.ts`), remove duplicate API route files (`index.js` in favor of `index.ts`), consolidate Vitest config to `vitest.config.ts`, migrate ESLint to Oxlint, remove tag-based publish trigger (publish only via PR merge to main), and align AGENTS.md with the PR-driven release flow.
- Updated dependencies
  - @oktis-works/validation@1.0.2
  - @oktis-works/config@1.0.2
  - @oktis-works/database@0.16.10
  - @oktis-works/auth@0.9.7
  - @oktis-works/theme-runtime@1.0.3
  - @oktis-works/core@1.0.4
  - @oktis-works/theme-builder@1.0.3

## 1.0.3

### Patch Changes

- Updated dependencies
  - @oktis-works/core@1.0.3
  - @oktis-works/database@0.16.9
  - @oktis-works/theme-builder@1.0.2
  - @oktis-works/theme-runtime@1.0.2

## 1.0.2

### Patch Changes

- fix: harden tenant settings, provider-neutral public rendering, theme hydration, and release configuration workflows
- Updated dependencies
  - @oktis-works/core@1.0.2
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
  - @oktis-works/core@1.0.1
  - @oktis-works/database@0.16.7
  - @oktis-works/theme-builder@1.0.1
  - @oktis-works/theme-runtime@1.0.1
  - @oktis-works/validation@1.0.1

## 1.0.0

### Major Changes

- Replace legacy theme rendering with isolated React/Solid theme artifacts and a request-scoped Theme SDK bridge. Remove string templates, legacy theme migrations, implicit framework resolution, and public CMS signature output.

### Patch Changes

- Updated dependencies
  - @oktis-works/config@1.0.0
  - @oktis-works/core@1.0.0
  - @oktis-works/theme-builder@1.0.0
  - @oktis-works/theme-runtime@1.0.0
  - @oktis-works/validation@1.0.0
  - @oktis-works/auth@0.9.5
  - @oktis-works/database@0.16.6

## 0.19.4

### Patch Changes

- fix(cli): resolve visual/UX bugs in okcms init wizard

  - Fix box repaint leakage on arrow navigation (exact painted-rows bookkeeping)
  - Fix misaligned right border (ANSI-aware padding via visibleLength/padTo)
  - Fix install loader repeating blocks in scrollback (maxRows cap + fitBlock)
  - Fix process hang after init (stdin pause-when-idle + real close/dispose)
  - Add regression tests for box rendering and loader fitting

## 0.19.3

### Patch Changes

- Ship the Mermaid field and editor-slot example as working, compatible extensions. The CLI now bundles mermaid-field into new projects, the admin preserves interactive plugin components, and CommonJS bcrypt imports work during plugin field synchronization.
- Updated dependencies
  - @oktis-works/auth@0.9.4

## 0.19.2

### Patch Changes

- Complete the tenant-scoped theme system correction, including secure preview, validated inheritance, atomic compiled artifacts, provider compatibility, and public rendering hardening.
- Updated dependencies
  - @oktis-works/config@0.7.4
  - @oktis-works/core@0.20.2
  - @oktis-works/database@0.16.5
  - @oktis-works/theme-builder@0.2.3
  - @oktis-works/theme-runtime@0.14.2
  - @oktis-works/validation@0.9.2

## 0.19.1

### Patch Changes

- Release v0.42.2: fix publish workflow tag checkout, add theme-builder README with sourcemap docs, fix CI trigger-publish to use actual tag ref
- Updated dependencies
  - @oktis-works/auth@0.9.3
  - @oktis-works/config@0.7.3
  - @oktis-works/core@0.20.1
  - @oktis-works/database@0.16.4
  - @oktis-works/theme-runtime@0.14.1
  - @oktis-works/theme-builder@0.2.2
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
  - @oktis-works/theme-runtime@0.14.0
  - @oktis-works/core@0.20.0
  - @oktis-works/theme-builder@0.2.1
  - @oktis-works/auth@0.9.2

## 0.18.0

### Minor Changes

- Add compiled React and Solid theme render engines.

  Themes can now declare `render.engine: "react" | "solid"` and export a
  server bundle that is built on the host by `okcms theme:build` (Vite SSR,
  `dist/theme-build.json` + `dist/server/entry.js`). Template themes keep the
  existing string-template path unchanged. `okcms dev` watches compiled themes
  and rebuilds them on save, while production deploys the host-built artifact.

### Patch Changes

- Updated dependencies
  - @oktis-works/validation@0.9.0
  - @oktis-works/theme-runtime@0.13.0
  - @oktis-works/theme-builder@0.2.0
  - @oktis-works/core@0.19.0
  - @oktis-works/auth@0.9.1
  - @oktis-works/config@0.7.2
  - @oktis-works/database@0.16.3

## 0.17.0

### Minor Changes

- feat(cli): add WizardPrompt with box-drawing UI (◈ ◇ │ → ●) for init command

## 0.16.0

### Minor Changes

- feat(cli): add WizardPrompt with box-drawing UI for init command

  The init command now uses WizardPrompt with custom box-drawing UI (◈ ◇ │ → ●) matching the wizard menu visual style instead of @clack/prompts default visual.

## 0.15.4

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.18.2

## 0.15.3

### Patch Changes

- Updated dependencies [f2d3d8d]
- Updated dependencies [8ee30e4]
  - @oktis-works/config@0.7.1
  - @oktis-works/database@0.16.2
  - @oktis-works/core@0.18.1

## 0.15.2

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @oktis-works/auth@0.9.0
  - @oktis-works/config@0.7.0
  - @oktis-works/core@0.18.0
  - @oktis-works/database@0.16.1

## 0.15.1

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.17.0
  - @oktis-works/database@0.16.0
  - @oktis-works/auth@0.8.6

## 0.15.0

### Minor Changes

- Add WordPress migration functionality and fix pre-existing test failures

  ### Features
  - Add `wp` command group for WordPress migration (import, validate)
  - Add `okcms wp import` and `okcms wp validate` subcommands
  - Implement WordPress database schema readers and mappers (users, content, taxonomies, menus, media, comments, etc.)
  - Add CLI wizard integration for `wp` command

  ### Bug Fixes
  - Fix CLI parser test failures by registering `wp` command in command catalog
  - Fix wizard test failure due to new command group shifting indices
  - Fix TypeScript errors in wp-migrate transformers, mappers, and validators
  - Remove unused imports and variables across wp-migrate modules

## 0.14.5

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.15.5
  - @oktis-works/core@0.16.5

## 0.14.4

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.15.4
  - @oktis-works/core@0.16.4

## 0.14.3

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.15.3
  - @oktis-works/core@0.16.3

## 0.14.2

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.15.2
  - @oktis-works/core@0.16.2

## 0.14.1

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.15.1
  - @oktis-works/core@0.16.1

## 0.14.0

### Minor Changes

- feat(wizard): selection and clean navigation between menus.

  - `SelectOptions` for arrow-key prompts (↑/↓ + Enter)
  - Linear 'b' = back across engine/mode/fields/sections
  - `clearScreen` on each step — no terminal pollution
  - Dyn db mode list (Engine → Mode → Fields)
  - Progress indicator [n/total] + hints (Enter keep · b back · Ctrl+C cancel)

### Patch Changes

- Updated dependencies
  - @oktis-works/config@0.7.0
  - @oktis-works/auth@0.8.5
  - @oktis-works/core@0.16.0
  - @oktis-works/database@0.15.0
  - @oktis-works/theme-runtime@0.12.0

## 0.13.8

### Patch Changes

- Updated dependencies
  - @oktis-works/auth@0.8.3
  - @oktis-works/config@0.6.5
  - @oktis-works/core@0.15.1
  - @oktis-works/database@0.14.3
  - @oktis-works/theme-runtime@0.11.1
  - @oktis-works/validation@0.8.1

## 0.13.7

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.15.0
  - @oktis-works/database@0.14.2
  - @oktis-works/theme-runtime@0.11.0
  - @oktis-works/validation@0.8.0
  - @oktis-works/auth@0.8.2

## 0.13.6

### Patch Changes

- Harden theme data typing and make the blue-green volume flag assertion deterministic in CI.

## 0.13.5

### Patch Changes

- Fix theme lifecycle, preview, rendering, security, tenant scoping, configuration validation, SDK contracts, pagination, and runtime inheritance behavior.
- Updated dependencies
  - @oktis-works/core@0.14.1
  - @oktis-works/database@0.14.1
  - @oktis-works/theme-runtime@0.10.1

## 0.13.4

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.14.0
  - @oktis-works/auth@0.8.1

## 0.13.3

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.13.0
  - @oktis-works/auth@0.8.0

## 0.13.2

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.12.0
  - @oktis-works/auth@0.7.10

## 0.13.1

### Patch Changes

- ### Security

  - **Bun runtime updated from 1.3.14 to 1.4.4** — fixes critical vulnerabilities:
    - CVE-2026-111497 (GHSA-663w-cv8g-jj2p): Brotli decoder out-of-bounds write (HIGH)
    - GHSA-26q8-h657-pf84: Compromised eMudhra (emSign) root certificates in trust store (HIGH)
    - Embedded Node.js updated from 24.3.0 to 26.3.0 — includes patches for CVE-2025-27210 (Windows path traversal) and CVE-2025-27209 (HashDoS)
  - **CI Node.js version pinned to 22.23** (security patch for Node 22.17.x CVEs)
  - **Root package.json engines updated**: `node >=22.23.0`, `bun >=1.4.4`

## 0.13.0

### Minor Changes

- ### Fixes

  - **db-prepare**: Import and call `seedDefaultFieldGroups()` in `prepareDb()` so default field groups are seeded on every `okcms dev`/`start`/`db:migrate`/`seed`, ensuring fresh projects have core-fields-post and core-fields-page available in admin

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.14.0
  - @oktis-works/auth@0.7.9
  - @oktis-works/core@0.11.5

## 0.12.1

### Patch Changes

- Default theme: remove the white frame around the site (UA body margin)

  The design system reset only reached the `[data-theme]` wrapper — the
  browser's default `<body>` margin (8px) kept showing as a blank white
  frame on every side (top/left/right/bottom), because `wrapDocument` emits
  a bare `<body>` with no reset of its own.

  Adds a page-level reset scoped with `:has([data-theme="default"])` so the
  stylesheet (also the last fallback of the project chain) never changes the
  page box of another theme. Guarded by a regression test.

## 0.12.0

### Minor Changes

- Default theme: blog page lists the latest posts

  New `posts.astro` template (declared in the theme manifest layouts): the
  page configured as the posts page now renders its title and intro from the
  page body plus the latest posts grid fed by the runtime `items` context —
  instead of the static page body only. Pairs with the runtime posts-page
  detection shipped in `@oktis-works/theme-runtime`.

### Patch Changes

- Updated dependencies
  - @oktis-works/theme-runtime@0.10.0

## 0.11.2

### Patch Changes

- Fix `okcms init` ETARGET: install ranges anchored per-package, not on the CLI

  The scaffolded package.json used a single ±1-minor window derived from the
  CLI's own version for ALL @oktis-works packages. Packages are versioned
  independently (plugin-runtime sits on 0.7.0 while the CLI walked to 0.11.x),
  so the CLI-derived window matched nothing for api, admin, worker and
  plugin-runtime — every fresh `okcms init` failed to install.

  - Each range is now anchored on the version actually published on npm
    (`getLatestVersion`, already used elsewhere in the CLI), then passed
    through the existing two-minor window of `appRangeFor` (which now anchors
    per package and tolerates the map running one minor ahead of the registry
    after a partial publish).
  - When the registry is unreachable, the scaffold falls back to a generated
    `APP_VERSIONS` map captured from the workspace manifests at build time
    (`scripts/generate-versions.mjs`, regenerated by `bun run build`), and logs
    the fallback.
  - Guards: unit tests for npm-first/fallback/missing-entry paths and a sync
    test asserting the committed map matches the workspace manifests, so the
    map can never silently drift again.

## 0.11.1

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.13.1
  - @oktis-works/core@0.11.4

## 0.11.0

### Minor Changes

- Redesigned default theme: header menu, footer, richer sections

  The default theme scaffolded by `okcms init` was minimal — no site header,
  no navigation, no footer and a bare stylesheet. The theme is now a proper
  starter design:

  - Sticky glass header with the site brand and the `header` menu rendered
    from the runtime `menus` context (`menus.header.items`).
  - Dark footer with the site description and the `footer` menu.
  - New `front-page.astro` template for the static homepage: renders the page
    body (hero/about/contact sections) plus a real "Latest posts" grid.
  - Gradient hero with CTA buttons, card grids with hover elevation, styled
    prose (headings, quotes, code), category badges on posts, a redesigned 404,
    and a responsive CSS design system (~10× larger) scoped under
    `[data-theme="default"]`.
  - Theme manifest bumped to 0.2.0 with `front-page` declared in
    `provides.layouts`; all manifest labels in English.

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @oktis-works/database@0.13.0
  - @oktis-works/theme-runtime@0.9.0
  - @oktis-works/auth@0.7.8
  - @oktis-works/core@0.11.3

## 0.10.10

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @oktis-works/database@0.12.1
  - @oktis-works/theme-runtime@0.8.1
  - @oktis-works/core@0.11.2

## 0.10.9

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.11.1

## 0.10.7

### Patch Changes

- Fix dev command user creation and CLI improvements

  - Fixed dev command to prompt for admin email/name/password when:
    - No users exist in database, OR
    - Existing user has invalid password hash (e.g., dummy hash from seed)
  - Fixed user creation ON CONFLICT to properly handle existing users
  - Fixed tenant_users role lookup to accept global roles (tenant_id IS NULL)
  - Fixed user creation ON CONFLICT to properly handle existing users
  - CLI scaffold: updated default DB_PORT to 5432 (consistent across all files)
  - Fixed theme activation in seed: activates default theme if none active
  - Fixed theme activation in seed: activates default theme if none active
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @oktis-works/core@0.11.0
  - @oktis-works/database@0.12.0
  - @oktis-works/theme-runtime@0.8.0
  - @oktis-works/auth@0.7.7

## 0.10.6

### Patch Changes

- 641e556: Fix demo content seed issues

  - Add unique constraint for menus (tenant_id, slug) - V020 migration
  - Fix demo content seed to use CTE-based upserts instead of ON CONFLICT to avoid constraint caching issues with connection pooling
  - Fix pages, posts, menus, and settings inserts to use CTE-based upserts (WITH upsert AS UPDATE ... INSERT ... WHERE NOT EXISTS)
  - Fix menus table unique constraint (V020) for ON CONFLICT (tenant_id, slug)
  - Fix content seed to use CTE-based upsert (WITH upsert AS UPDATE ... INSERT ... WHERE NOT EXISTS) to avoid constraint caching issues with connection pooling
  - Fix tenant_users role lookup to accept global roles (tenant_id IS NULL)
  - Fix user creation ON CONFLICT to properly handle existing users
- Updated dependencies [641e556]
  - @oktis-works/database@0.11.0
  - @oktis-works/auth@0.7.6
  - @oktis-works/core@0.10.3

## 0.10.5

### Patch Changes

- 7df7caa: Fix demo content seed issues

  - Add unique constraint for content (tenant_id, type, slug) - V019 migration
  - Fix seed demo content ON CONFLICT for users email and tenant_users
  - Fix seed demo content ON CONFLICT for content (tenant_id, type, slug)
  - Fix menus seed ON CONFLICT
  - Fix reading settings ON CONFLICT
- Updated dependencies [7df7caa]
  - @oktis-works/database@0.10.2
  - @oktis-works/core@0.10.2

## 0.10.4

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.10.1
  - @oktis-works/core@0.10.1

## 0.10.3

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.10.0
  - @oktis-works/database@0.10.0
  - @oktis-works/auth@0.7.5

## 0.10.2

### Patch Changes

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
- Updated dependencies
  - @oktis-works/core@0.9.0
  - @oktis-works/database@0.9.0
  - @oktis-works/theme-runtime@0.7.0
  - @oktis-works/auth@0.7.4

## 0.10.1

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.8.0
  - @oktis-works/auth@0.7.3

## 0.10.0

### Minor Changes

- WordPress-parity items 9 and 20: new `okcms i18n:extract` command (extracts api.i18n.translate()/__() keys from plugin sources into locales/<locale>.json, preserving existing translations) and the plugin migrations schema delivered with the project migrations.

### Patch Changes

- Updated dependencies [12d1963]
- Updated dependencies [12d1963]
- Updated dependencies
  - @oktis-works/core@0.7.0
  - @oktis-works/validation@0.7.0
  - @oktis-works/database@0.8.0
  - @oktis-works/auth@0.7.2
  - @oktis-works/config@0.6.4
  - @oktis-works/theme-runtime@0.6.4

## 0.9.7

### Patch Changes

- Updated dependencies [562e5c1]
  - @oktis-works/core@0.6.1

## 0.9.6

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.6.0
  - @oktis-works/auth@0.7.1
  - @oktis-works/config@0.6.3
  - @oktis-works/database@0.7.1
  - @oktis-works/theme-runtime@0.6.3

## 0.9.5

### Patch Changes

- Updated dependencies
  - @oktis-works/auth@0.7.0
  - @oktis-works/database@0.7.0
  - @oktis-works/config@0.6.2
  - @oktis-works/core@0.5.15
  - @oktis-works/theme-runtime@0.6.2

## 0.9.4

### Patch Changes

- Updated dependencies
  - @oktis-works/auth@0.6.0
  - @oktis-works/database@0.6.0
  - @oktis-works/config@0.6.1
  - @oktis-works/core@0.5.14
  - @oktis-works/theme-runtime@0.6.1

## 0.9.3

### Patch Changes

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
- Updated dependencies [3da0733]
  - @oktis-works/config@0.6.0
  - @oktis-works/auth@0.5.6
  - @oktis-works/core@0.5.13
  - @oktis-works/database@0.5.8

## 0.9.2

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.5.7
  - @oktis-works/core@0.5.12

## 0.9.1

### Patch Changes

- Updated dependencies
  - @oktis-works/validation@0.6.0
  - @oktis-works/core@0.5.11

## 0.9.0

### Minor Changes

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

### Patch Changes

- fix(theme-build): `theme:build` não apaga mais o `dist/theme.css` de temas sem entry

  Para `engine: css` sem entry convencional (ex.: o tema default, que tem o CSS
  direto em `dist/theme.css`), `buildThemeStyles` devolvia `css: ""` e
  `buildThemeStylesOnDisk` gravava por cima — truncando o stylesheet servido em
  0 bytes, silenciosamente. Agora `entry` nulo vira no-op seguro: o artefato é
  preservado e o comando reporta `skipped: true` com warning orientando o autor.

  Coberto por `theme-build.test.ts` (caso entry-null + caso scss com entry).
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @oktis-works/core@0.5.10
  - @oktis-works/theme-runtime@0.6.0

## 0.8.14

### Patch Changes

- ce6aef8: - **Unificação do manifesto de tema — `theme.json` é o canônico único**: fim da redundância `manifest.json`/`theme.json` (o tema default nascia com o nome legado enquanto `theme:create` já gerava o novo).
    - `okcms init` agora grava `themes/default/theme.json` (antes: `manifest.json`).
    - **Migração automática nos projetos existentes**: os entry points do CLI — `okcms update`, `okcms redeploy` (execução real, nunca `--dry-run`), `okcms dev`, `okcms start`, `okcms theme:build` e `okcms theme:manage` — renomeiam `manifest.json` → `theme.json` onde o legado ainda existe (novo `theme-migrate.ts`: idempotente, nunca sobrescreve um `theme.json` já presente, sem permissão de escrita = tenta na próxima execução).
    - **Fallbacks removidos dos leitores**: `themeManifestPath` (theme-build), `theme:manage --info`, `ThemeLoader` (theme-runtime) e `ThemeService.syncFromDirectory` (core) leem só `theme.json`.
    - `manifest.json` continua canônico apenas para **plugins** (caso legítimo de pacotes npm) — fora deste escopo.
- Updated dependencies [ce6aef8]
  - @oktis-works/theme-runtime@0.5.8
  - @oktis-works/core@0.5.9

## 0.8.13

### Patch Changes

- 2f2919f: - **Plugins no boot**: novo `bootstrapPlugins` — lê do banco os plugins habilitados (ACTIVATED/RUNNING), chama `register(registry)`, descarrega os desabilitados e isola falhas (plugin quebrado não derruba o boot nem dos outros nem do processo). `core.bootstrap()` chama `syncEnabledPlugins` e cobre API, web e worker num ponto só; ativar/desativar pela API sincroniza o processo na hora.
  - **Loader**: descobre o `manifest.json` gerado pelo scaffold (fallback atrás de `package.json` de pacotes npm).
  - **CLI**: comando `okcms prerender`/SSG removido por completo (comando, wizard, parser e docs do scaffold).
  - **Admin**: `AtGlanceWidget` sem versão de app — Storage vira stat próprio; removidos `lib/version.ts` e a chave i18n `dashboard.widgets.version`.
  - **Docs**: auditoria de promessas falsas em todos os `.md` do projeto e nos templates gerados — exemplo de plugin com hooks reais (`content:query`, `after_publish_content_post`), `plugin:manage/theme:manage --disable` descrito como estado local, `update/redeploy` sem assumir blue/green, SSR-only e "sandbox" não anunciado como isolamento de execução.
- Updated dependencies [2f2919f]
  - @oktis-works/core@0.5.8
  - @oktis-works/theme-runtime@0.5.7

## 0.8.12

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

## 0.8.11

### Patch Changes

- 1951e81: Fix crítico: `okcms dev` falhava com "required variable DB_PASSWORD is missing a value" mesmo com `DB_PASSWORD` preenchido na `.env` da raiz.

  - CAUSA: o bun carrega o `.env` do cwd no START de cada processo e não sobrescreve o que já está definido. O menu `okcms` nasce com o snapshot do template do `okcms init` (`DB_PASSWORD=` vazio); a entrevista grava o valor só no ARQUIVO; o `okcms dev` spawnado herda `DB_PASSWORD=''` — e a env vazia do processo vence o `--env-file` na interpolação do docker compose (`''` conta como ausente no `${DB_PASSWORD:?...}`).
  - FIX (3 camadas):
    - `runCompose` agora spawna o docker com `projectProcessEnv(cwd)`: valores não-vazios da `.env` da raiz sobrescrevem o snapshot do processo (todas as chamadas — infra, lanes, app);
    - `syncProcessEnv`: quem grava o `.env` (entrevista do wizard, `okcms config`) sincroniza `process.env`, e o `okcms dev` cura o processo a partir do arquivo antes de subir infra/migrations (sem isso, as migrations conectariam com o placeholder vazio enquanto o compose criava o banco com o valor do arquivo);
    - valor vazio no arquivo não toca o processo — exportação de shell/CI segue valendo.

## 0.8.10

### Patch Changes

- Fix crítico: docker compose não encontra DB_PASSWORD no .env.

  - CAUSA: docker compose lê .env do DIRETÓRIO DO COMPOSE FILE (ex:
    infrastructure/compose/), não do cwd (raiz do projeto). Se o .env tem
    DB_PASSWORD preenchido, o compose não o vê e falha na interpolação.
  - FIX: todas as chamadas compose (infraCompose, laneCompose, appCompose)
    agora passam --env-file <cwd>/.env explicitamente.
  - Verificado: sem --env-file → "required variable DB_PASSWORD is missing";
    com --env-file → POSTGRES_PASSWORD corretamente interpolado.

## 0.8.9

### Patch Changes

- Wizard: entrevista .env reduzida aos campos ESSENCIAIS.

  - Nova prop `essential` em EnvField — só campos essenciais entram na entrevista
  - Essenciais: DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD, DATABASE_URL, JWT_SECRET, REDIS_HOST
  - Resto (rate limit, cache TTL, storage S3, worker concurrency, deploy, tema): defaults seguros, configurável com `okcms config`
  - Entrevista cai de ~45 prompts para ~9 (engine select + mode select + 5 DB + JWT_SECRET + REDIS_HOST)
  - Dica no resumo: "Configurações avançadas: okcms config"
  - Navegação linear com 'b' em todos os passos (engine ← mode ← campos ← outras seções)
  - Testes atualizados para o novo fluxo (DB_HOST no lugar de PORT)

## 0.8.8

### Patch Changes

- Fix: DB_ENGINE não é mais perguntado duas vezes na entrevista .env.

  - O engine select (PostgreSQL/MySQL/MariaDB) já define DB_ENGINE — o campo
    regular DB_ENGINE foi removido da lista de passos (era perguntado como
    [1/8] logo após o select, redundante)
  - Alinhado no helper de teste

## 0.8.7

### Patch Changes

- Fix: conteúdo dos selects não multiplica mais com setas rápidas.

  - `SelectOptions.fullClear` — usa ESC[2J+ESC[H (limpa tela inteira) em cada repaint do navigate
  - Aplicado nos selects da entrevista .env (engine, mode, skip) — terminais WSL/Windows que não processam ESC[nA rápido o suficiente agora renderizam limpo
  - Demais selects do CLI (menu, fluxos, catálogo) mantêm o comportamento anterior (ESC[nA+ESC[0J)

## 0.8.6

### Patch Changes

- Wizard: navegação linear real na entrevista .env (b = passo anterior em qualquer ponto).

  - Lista plana de passos (engine → mode → campo DB → campos de cada seção na ordem ENV_SECTIONS)
  - 'b' em QUALQUER passo volta ao anterior: campo DB → mode select → engine select → seção anterior
  - Engine e mode selects ganham opção "← Voltar" — selecionar o engine errado não te prende mais
  - __db_mode (marcador interno) removido do .env antes de gravar — não vaza pro docker compose
  - Quando `when` muda (ex: troca de engine), a lista de passos é reconstruída mantendo a posição

## 0.8.5

### Patch Changes

- Wizard: navegação limpa campo a campo (Back/Next) na entrevista .env.

  - Cada campo limpa a tela antes de mostrar (ANSI clearScreen) — zero lixo no terminal
  - Tecla 'b' volta ao campo anterior para re-editar (prompt.askWithBack / prompt.secretWithBack)
  - Progress indicator [n/total] + dica "Enter = manter · b = voltar · Ctrl+C = cancelar tudo"
  - Fix crítico: loop infinito no select de modo de conexão (continue dentro do if database re-executava a seção)
  - Fix: helper de teste alinhado à ordem real de ENV_SECTIONS (app → database → ...)

## 0.8.4

### Patch Changes

- Wizard: navegação limpa entre campos (Back/Next) com tela limpa.

  - Cada campo da entrevista `.env` agora limpa a tela antes de mostrar (clearScreen)
  - Navegação com tecla 'b' (Back) para voltar ao campo anterior e re-editar
  - Dica visual: "Enter = manter · b = voltar · Ctrl+C = cancelar tudo"
  - Tela limpa entre seções e campos - sem lixo no terminal
  - Funciona em todos os campos da entrevista `.env` (47 campos)
  - Tela limpa também nos fluxos guiados (init, dev, deploy, update)
  - Tela limpa no menu de falha (doctor/retry/menu)

## 0.8.3

### Patch Changes

- Wizard env interview: clean screen between sections.

  - `runEnvInterview` clears screen on entry
  - Each section (Application, Database, Redis, Auth, Storage, Worker, Cache, Ports, Theme, Deploy) clears screen before showing fields
  - Clean navigation through all 10 sections of the .env interview

## 0.8.2

### Patch Changes

- Wizard flows: clean screen between all flow steps.

  - `flowInit`, `flowDev`, `flowDeploy` (blue-green/simple/pm2), `flowUpdate` now clear screen on entry
  - `flowsMenu` clears screen when opened
  - `envStep`, `precheckDeploy`, `failureMenu` clear screen before prompting
  - Complete clean navigation in guided flows — no terminal pollution between steps

## 0.8.1

### Patch Changes

- Wizard navigation improvements:

  - Clear screen between menu transitions (`clearScreen` using ANSI escape codes) — no more terminal pollution when navigating between menus
  - Sub-menus (flows, commands, env, status) now clear screen on entry
  - Status screen (`okcms menu` → status) now waits for Enter before returning to main menu
  - Fixed: `DATABASE_URL` no longer appears in individual DB connection mode (was incorrectly shown even after selecting "Individual values")
  - Added internal `__db_mode` marker to track connection mode and filter fields correctly

## 0.8.0

### Minor Changes

- Wizard: DB engine selection (PostgreSQL/MySQL/MariaDB) and individual container control.

  - New `DB_ENGINE` field (postgres/mysql/mariadb) with dynamic defaults for port and compose service
  - Database section now asks engine first, then connection mode (DATABASE_URL vs individual fields)
  - `runDev` and `ensureRedisOnHost` now ask individually for DB container and Redis container
  - Support for MySQL 8 and MariaDB 11 compose services with proper healthchecks
  - `waitForDatabaseReady` replaces `waitForPostgresReady` with engine-aware logic (pg_isready for Postgres, mysqladmin ping for MySQL/MariaDB)
  - Error messages and prompts are engine-agnostic

## 0.7.3

### Patch Changes

- Fix: wizard-i18n Catalog interface missing new DB mode keys (envDbModeChoose, envDbModeConnectionString, etc.) — caused typecheck failure in CI.

## 0.7.2

### Patch Changes

- Wizard: seção de banco agora pergunta o modo de conexão antes dos campos.

  - **Connection string (DATABASE_URL)**: usuário informa a URL única; `DB_PASSWORD` é gerado automaticamente para a infra local (o compose precisa dele para `POSTGRES_PASSWORD`).
  - **Valores individuais (DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD)**: fluxo original campo a campo.

  Corrige o erro "required variable DB_PASSWORD is missing a value" ao subir a infra quando o usuário escolhia connection string.

## 0.7.1

### Patch Changes

- Fix: validação de `PUBLIC_API_URL` aceita agora caminhos relativos (`/api`, `/api/v1`) além de URLs completas (`https://...`). O default do scaffold `/api` era rejeitado incorretamente.

## 0.7.0

### Minor Changes

- Wizard interativo completo: rodar `okcms` sem argumentos num TTY abre o menu guiado com todos os comandos do CLI (agrupados por área, destrutivos marcados com ⚠ e confirmação extra, cada execução imprimindo primeiro o espelho `$ okcms …`), 5 fluxos guiados (`init`, `dev`, `deploy` blue-green/simple/pm2, `update`) com pré-checagens de projeto/docker/portas e menu de falha (doctor · retry · menu), entrevista dos 47 campos do `.env` (explicação por campo, valor atual com segredos mascarados, Enter mantém, nada gravado até a confirmação única do resumo, Ctrl+C descarta o plano), status adaptativo (docker · infra · apps · `.env`) com sugestão do próximo passo, troca de idioma en/pt em sessão (sintaxe de comandos/flags nunca traduzida) e Ctrl+C durante processos longos retornando ao menu em vez de matar o assistente. Fora de TTY o comando puro continua imprimindo o help estático (automação intacta) e `okcms menu` é o alias explícito. Corrigido loop infinito de `secret`/`ask` do `prompt.ts` em EOF (Ctrl+D ou pipe fechado).

## 0.6.5

### Patch Changes

- `okcms dev` fix round after real-world usage: (1) waits for Postgres to accept connections (`pg_isready`, 60s timeout) before schema/seed/migrations — kills the "the database system is starting up" race on a fresh volume; (2) makes Redis reachable from host processes: the infra compose keeps Redis network-only for production, so the dev writes a loopback-only override in `.data/dev-infra.override.yml` (gitignored, never read by `okcms deploy`; named volume untouched) and recreates just the redis service — kills the `ECONNREFUSED 127.0.0.1:6379` spam from api/worker; (3) prints the final URLs (API · Admin · Web on localhost) like `okcms start`, and surfaces an actionable hint when the database is unreachable instead of a raw stack trace.

## 0.6.4

### Patch Changes

- Novo comando `okcms dev`: setup + run de desenvolvimento num comando só — completa o `.env` (gera segredos que faltam, nunca sobrescreve valores existentes, respeita `DATABASE_URL`), sobe a infra do projeto via compose (a mesma que os alvos de `okcms deploy` reutilizam; sem Docker avisa e segue sem gravar workarounds), aplica schema + seed + migrations, cria o primeiro admin `SUPER_ADMIN` quando o banco está vazio (mesmo caminho do `user:create`) e sobe os apps (`start`). Reexecutável (depois de `docker compose down -v` recria tudo), recusa rodar em container (host-only, `--force` é o escape), exige `--yes` fora de TTY com `--email/--name/--password` para o primeiro usuário, e lembra no fim o ponto de colisão com o deploy: `okcms stop` antes de `okcms deploy` (os processos do dev ocupam as portas dos containers). Flags: `--yes`, `--skip-start`, `--no-infra`, `--email`, `--name`, `--password`, `--force`. README (raiz + gerado, EN/PT) documenta o comando e o caminho dev → deploy.

## 0.6.3

### Patch Changes

- Docs atualizados: o README do projeto (PT/EN) descreve agora o assistente `okcms update` por etapa (y/n em pacotes → migrations → deploy) e as migrations embutidas no pacote sincronizadas em `./migrations` sem destruir; `--mode download` documentado como pacotes + sync de migrations. THEME.md (PT/EN): exemplo de template corrigido — `{{this.title}}`/`{{this.excerpt}}` não existem no engine; a sintaxe real é `{{title}}`/`{{excerpt}}` (o `{{#each}}` espalha o item no contexto).

## 0.6.2

### Patch Changes

- `okcms update` simplificado com assistente sim/não por etapa: atualizar pacotes `@oktis-works/*` no host? baixar migrations pendentes para `./migrations`? fazer o deploy agora? — cada "não" pula a etapa. O pacote agora embute todas as `migrations/*.sql` do repositório (copiadas no build) e as sincroniza com `./migrations` do projeto de forma não destrutiva: só copia o que falta, pula idênticas e mantém o arquivo local diante de conflito (reportando-o). `--mode deploy` (automação) sincroniza as migrations em silêncio antes do pipeline — o `db:migrate` lê exatamente essa pasta.

## 0.6.1

### Patch Changes

- Updated dependencies []:
  - @oktis-works/core@0.5.6

## 0.6.0

### Minor Changes

- Fix scaffold .env template with complete auth configuration

  ## Changes
  - Added all missing auth config vars to scaffold `.env`: `AUTH_COOKIE_*`, `JWT_EXPIRES_IN=15m`, `REFRESH_TOKEN_EXPIRES_IN=7d`, `BCRYPT_ROUNDS`, `AUTH_CSRF_*`
  - Added Vite proxy support via `ADMIN_API_PROXY_TARGET` and `PUBLIC_API_URL=/api`
  - Fixed JWT expiry confusion (was 7d for access token, now 15m)
  - Enables cross-port cookie sharing in local dev without lvh.me

## 0.5.5

### Patch Changes

- Fix "Missing refresh token" error on login in local development

  ## Problem
  When running OkCMS locally with `okcms start`, the admin (port 3011) and API (port 3000) run on different ports. The auth cookies (including refresh_token) were set with `SameSite=lax`, which blocks cookies on cross-origin fetch requests. This caused the refresh token to not be sent when the admin made API calls, resulting in "Missing refresh token" errors.

  ## Solution
  1. **Added Vite proxy to admin** (`apps/admin/astro.config.mjs`): In development, the admin now proxies `/api/*` requests to the API server. This makes admin and API same-origin (both on port 3011), allowing cookies to work with `SameSite=lax`.

  2. **Updated scaffold** (`packages/cli/src/scaffold.ts`): New projects now get a complete `.env` with all auth configuration variables:
     - `AUTH_COOKIE_DOMAIN`, `AUTH_COOKIE_SAMESITE`, `AUTH_COOKIE_SECURE`
     - `AUTH_COOKIE_ACCESS_MAXAGE`, `AUTH_COOKIE_REFRESH_MAXAGE`
     - `JWT_EXPIRES_IN=15m` (access token), `REFRESH_TOKEN_EXPIRES_IN=7d` (refresh token)
     - `BCRYPT_ROUNDS`, `AUTH_CSRF_*` settings
     - `ADMIN_API_PROXY_TARGET` for the Vite proxy
     - `PUBLIC_API_URL=/api` to use relative URLs via proxy

  3. **Fixed JWT expiry confusion** in template `env.example`: Was `JWT_EXPIRES_IN=7d` (wrong for access token), now correctly `JWT_EXPIRES_IN=15m` and `REFRESH_TOKEN_EXPIRES_IN=7d`.

  4. **Updated admin API client** (`apps/admin/src/lib/api.ts`): Supports relative `PUBLIC_API_URL` (e.g., `/api`) for proxy usage.

  ## For existing projects
  Add to `.env`:
  ```bash
  # Enable Vite proxy (simpler than lvh.me)
  PUBLIC_API_URL=/api
  ADMIN_API_PROXY_TARGET=http://localhost:3000
  # Ensure these are set:
  AUTH_COOKIE_SAMESITE=lax
  AUTH_COOKIE_SECURE=false
  JWT_EXPIRES_IN=15m
  REFRESH_TOKEN_EXPIRES_IN=7d
  ```
  Then restart with `okcms start`.
- Updated dependencies []:
  - @oktis-works/config@0.5.5
  - @oktis-works/core@0.5.5
  - @oktis-works/auth@0.5.5
  - @oktis-works/database@0.5.5
  - @oktis-works/theme-runtime@0.5.5
  - @oktis-works/validation@0.5.5

## 0.4.22

### Patch Changes

- Updated the Bun workspace lockfile so frozen installs work in the npm publishing workflow.

## 0.4.21

### Minor Changes

- Replaced Operations with audit Logs and configurable log retention.
- Added a dedicated Webhooks manager with multi-event selection and configurable authentication.
- Removed unused Events and Deployments admin API routes from the pre-release surface.

## 0.4.20

### Minor Changes

- Replaced the generic Content page with per-content-type navigation and routes.
- Added singleton content types, editable core types, and Lucide-configurable sidebar icons.

## 0.4.19

### Minor Changes

- Added WordPress-style content navigation with dynamic post type links, taxonomy dropdowns and taxonomy term management.
- Reworked content creation and editing into a classic editor workspace with a rich-text canvas, publish panel and contextual fields.
- Settings navigation is now collapsible, and the admin footer identifies Oktis Works with the CMS repository link.

## 0.4.18

### Minor Changes

- `okcms init` now generates the development CSRF origin and auth-cookie settings, and installs the CLI as a local project binary.
- Redesigned CLI output around the OKCMS identity: grouped command map, command-level help, quick-start guidance, and consistent error messages.
- Admin sidebar and language selector now react immediately to locale changes; dashboard widget spacing and the Settings icon were refined.

## 0.3.3

### Minor Changes

- `okcms init` asks whether to install the project dependencies right after the language prompt (same arrow-key menu; `--no-install` skips for CI/scripts) and installs with a live loader: bun detection with npm fallback, animated spinner and each package's real version as it lands (streamed from bun, reconciled from `node_modules` for npm)
- Redesigned post-init summary: compact English output — numbered quick start (`cd` + `Read README.md to get started`) plus DEV and PROD command sections, never wider than 80 columns

## 0.3.2

### Patch Changes

- Docker build hardening: deterministic production install (single `bun install --production --frozen-lockfile`, no fallbacks) and expanded `.dockerignore` for a leaner, more reproducible image build

## 0.3.1

### Patch Changes

- Fix @oktis-works/admin missing bin/admin.js entry point for standalone Astro server

## 0.3.0

### Minor Changes

- Interactive everywhere: every `okcms` menu is navigated with ↑/↓ and confirmed with
  Enter (native arrow-key prompts, zero dependencies), all terminal output is English
  and the wording is shorter and plainer.
- New deploy target — **simple containers behind the nginx proxy** (`docker-compose.app.yml`,
  project `okcms-app`, no lanes/green/swap) — side by side with blue/green lanes and PM2 in
  `okcms deploy`, `okcms update --mode deploy` and `okcms redeploy`.
- The target is asked on every deploy/update/redeploy and remembered in
  `.deploy/state.json` (plus `--target blue-green|simple|pm2` to skip the menu).
- `okcms deploy` (first deploy) no longer exposes `--no-cache` / `--remove-orphans` —
  those belong to `redeploy` and `update --mode deploy`.
- `okcms init` asks for the project directory when none is given and prints a shorter,
  aligned summary.

## 0.2.1

### Minor Changes

- Histórico/rollback unificado, comando deploy (Docker/PM2), docs auto-atualizadas no update/deploy
## 0.2.0

### Minor Changes

- F0–F4: deploy Docker blue/green, wizards da CLI, redeploy de extensões e documentação bilíngue

  - **F0/F1** — CLI de zero dependências com prompt próprio (menu numerado,
    confirmação, input com validação e segredo sem eco) e guardas: a CLI recusa
    rodar dentro de container e nunca monta `docker.sock`.
  - **F1** — `.env` com schema validado (`env-schema`), wizard interativo do
    `okcms config` (seções, `--list`, `--set`, `--section`, `--show-secrets`)
    e editor de `.env` que preserva comentários e ordem das linhas.
  - **F2** — assets de deploy canônicos dentro da CLI (Dockerfile único com os
    4 entrypoints, composes de infra e de lanes, template do nginx) espelhados
    em `infrastructure/**` por `scripts/sync-infrastructure.ts`, com teste de
    sincronia byte a byte.
  - **F3** — `okcms update` com wizard: **baixar pacotes** (default sem TTY, o
    `-i` clássico não muda) ou **deploy blue/green** (`--mode deploy`) — build,
    migrations no host antes do tráfego, healthcheck, swap do proxy via
    `nginx -s reload`, drenagem do worker e rollback.
  - **F4** — `okcms redeploy` para instalar plugin/tema (stage do SQL do plugin
    em `migrations/`, build do `dist/theme.css` de todo tema e novo deploy),
    `okcms doctor` com checagens de docker/compose/lane/proxy e `theme:build`
    passando a usar o mesmo pipeline de build de tema.
  - **Docs** — `README` e todos os guias de `docs/` em inglês e português
    (`*.pt-BR.md`), e `okcms init --lang en|pt` escolhendo a língua das docs
    geradas no projeto (menu com TTY, default inglês e `--lang` em CI).

### Patch Changes

- Updated dependencies []:
  - @oktis-works/auth@0.2.0
  - @oktis-works/config@0.2.0
  - @oktis-works/core@0.2.0
  - @oktis-works/database@0.2.0
  - @oktis-works/theme-runtime@0.2.0

## 0.1.14

### Patch Changes

- Updated dependencies []:
  - @oktis-works/core@0.1.14
  - @oktis-works/auth@0.1.14
  - @oktis-works/config@0.1.14
  - @oktis-works/database@0.1.14
  - @oktis-works/theme-runtime@0.1.14

## 0.1.13

### Patch Changes

- Updated dependencies []:
  - @oktis-works/config@0.1.13
  - @oktis-works/auth@0.1.13
  - @oktis-works/core@0.1.13
  - @oktis-works/database@0.1.13
  - @oktis-works/theme-runtime@0.1.13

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
  - @oktis-works/auth@0.1.12
  - @oktis-works/core@0.1.12
  - @oktis-works/config@0.1.12
  - @oktis-works/theme-runtime@0.1.12

## 0.1.11

### Patch Changes

- Log de start do admin com URL correta: `http://` no lugar de `https://` (o `@astrojs/node` calcula o protocolo com `server instanceof https.Server`, que sob Bun responde `true` até para `http.Server`) e sem a linha `network:` com IP interno de WSL. Deps internas publicadas como range `^X.Y.Z` em vez de pin exato — o consumidor resolve a versão atual via `bun update` sem cópias aninhadas stale (ex.: `api` preso em `database@0.1.3`) e dependentes não precisam ser republicados a cada patch.
- Updated dependencies []:
  - @oktis-works/validation@0.1.11
  - @oktis-works/core@0.1.11
  - @oktis-works/config@0.1.11
  - @oktis-works/database@0.1.11
  - @oktis-works/theme-runtime@0.1.11

## 0.1.10

### Patch Changes

- Updated dependencies []:
  - @oktis-works/database@0.1.10
  - @oktis-works/core@0.1.10
  - @oktis-works/config@0.1.10
  - @oktis-works/theme-runtime@0.1.10

## 0.1.9

### Patch Changes

- Corrige `okcms db:migrate` em banco fresco (erro `relation "migrations" does not exist`):

  - `ensureCoreSchema` (novo em `@oktis-works/database`): aplica o schema core **uma única vez**, detectado via `to_regclass` — o schema tem `CREATE POLICY` (não idempotente) e a tabela `migrations` tem FK para `tenants`, ou seja, num banco novo nada existia;
  - `resolveTenantId` (novo): traduz o `--tenant` (slug) para o UUID real de `tenants.slug`, criando o tenant `default` na primeira vez — antes o runner recebia a string `"default"` e quebraria com `invalid input syntax for type uuid`;
  - CLI: novo `prepareDb` (init + schema + tenant) nos comandos `db:migrate`, `db:rollback` e `db:status`;
  - NOTICEs 42701 do Postgres (colunas redundantes do próprio schema) suprimidos no bootstrap via `client_min_messages = warning`;
  - testes: `bootstrap.test.ts` com 7 cenários de banco fresco — 411 no total.
- Updated dependencies []:
  - @oktis-works/database@0.1.9
  - @oktis-works/validation@0.1.9
  - @oktis-works/core@0.1.9
  - @oktis-works/config@0.1.9
  - @oktis-works/theme-runtime@0.1.9

## 0.1.8

### Patch Changes

- Scaffold executável sem CLI global (corrige `okcms: command not found`):

  - `package.json` gerado ganha `scripts` (start, stop, status, doctor, migrate, backup) — npm/bun injetam `node_modules/.bin` no PATH, então `bun run migrate` / `npm run start` funcionam logo após o init;
  - next-steps do `init` imprime `npx okcms db:migrate` / `npx okcms start` / `npx okcms --help` (com alternativa `bun run`);
  - README: callout explicando a CLI local (npx/bunx + atalhos + `bun add -g` opcional), quickstart e blocos comandos com prefixo `npx`, aviso na tabela de comandos;
  - PLUGIN.md e THEME.md: blocos com `npx` + nota de CLI global;
  - testes: scripts do manifest, docs com `npx` e output do next-steps (404 no total).
- Updated dependencies []:
  - @oktis-works/validation@0.1.8
  - @oktis-works/core@0.1.8
  - @oktis-works/config@0.1.8
  - @oktis-works/database@0.1.8
  - @oktis-works/theme-runtime@0.1.8

## 0.1.7

### Patch Changes

- README do scaffold ganha seção **Produção** com os dois caminhos: pm2 (ecosystem.config.js com um processo por app, `pm2 startup/save/reload/logs`, worker com `WORKER_MODE=pm2` nativo) e Docker imutável (build do `apps/api/Dockerfile`, atualização/rollback por tag, migrate como passo de deploy), além de checklist de produção (NODE_ENV, JWT_SECRET, TLS, versões fixas, backup, Redis real, doctor).
- Updated dependencies []:
  - @oktis-works/validation@0.1.7
  - @oktis-works/core@0.1.7
  - @oktis-works/config@0.1.7
  - @oktis-works/database@0.1.7
  - @oktis-works/theme-runtime@0.1.7

## 0.1.6

### Patch Changes

- Scaffold gera documentação para o usuário final: `README.md` (visão do sistema, uso local e Docker, tabela de comandos, banco e conexão), `PLUGIN.md` (guia de desenvolvimento de plugins: manifest, hooks, fluxo create/instal/gestão, publicação) e `THEME.md` (temas: templates, engines css/scss/tailwind, build com isolamento, ativação). Arquivos não são sobrescritos em re-init.
- Updated dependencies []:
  - @oktis-works/validation@0.1.6
  - @oktis-works/core@0.1.6
  - @oktis-works/config@0.1.6
  - @oktis-works/database@0.1.6
  - @oktis-works/theme-runtime@0.1.6

## 0.1.5

### Patch Changes

- Scaffold para dev local completo: `@oktis-works/worker` nas dependências (filas/jobs) e `@oktis-works/cms` nas devDependencies (CLI fixada no projeto). `okcms start` agora sobe o worker junto (api + admin + web + worker; flag `--worker`/`-W`). Correção: o range das dependências passa a ser `^MAIOR.MENOR.0` em vez de `^versão-exata-do-CLI` — com apps independentes no changesets, a range exata quebrava o `install` com ETARGET quando CLI e apps não eram publicados juntos (caso do 0.1.4).
- Updated dependencies []:
  - @oktis-works/validation@0.1.5
  - @oktis-works/core@0.1.5
  - @oktis-works/config@0.1.5
  - @oktis-works/database@0.1.5
  - @oktis-works/theme-runtime@0.1.5

## 0.1.4

### Patch Changes

- Conexão com o banco com dois formatos à escolha do usuário: `DATABASE_URL` (tem precedência) ou variáveis separadas `DB_HOST/DB_PORT/DB_NAME/DB_USER/DB_PASSWORD`. `.env` é a fonte única de conexão — `okcms.config.json` deixou de ter bloco `database` (mantém só estrutura: nome, ports, storage, dirs). `okcms doctor` aceita os dois formatos (check `database` + `db-tcp`, agora também `mysql://`).
- Updated dependencies []:
  - @oktis-works/config@0.1.4
  - @oktis-works/validation@0.1.4
  - @oktis-works/core@0.1.4
  - @oktis-works/database@0.1.4
  - @oktis-works/theme-runtime@0.1.4

## 0.1.3

### Patch Changes

- Scaffold zero-config: `okcms init` agora gera o `package.json` do projeto com os apps do OkCMS (@oktis-works/api, admin, web) já como dependências na versão do CLI e instala tudo automaticamente (bun, com fallback para npm). `okcms update` passa a funcionar de imediato e o `okcms build` degrada com mensagem clara fora de workspaces (os apps vêm pré-compilados do npm).
- Updated dependencies []:
  - @oktis-works/validation@0.1.3
  - @oktis-works/core@0.1.3
  - @oktis-works/config@0.1.3
  - @oktis-works/database@0.1.3
  - @oktis-works/theme-runtime@0.1.3
