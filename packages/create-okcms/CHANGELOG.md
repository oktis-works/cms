# create-okcms

## 1.0.10

### Patch Changes

- Ship a working validation shim and align internal ranges with the unified
  `@oktis-works/cms` version line.
  
  - `@oktis-works/validation` published 3.0.1 without `dist/` because the root
    build only compiled `packages/cms`; the package now builds with the rest of
    the workspace (its `build` script pointed at a non-existent
    `tsconfig.build.json`). 3.0.2 is the first shim tarball that actually
    resolves.
  - `create-okcms` now depends on `@oktis-works/cms ^3.0.0` instead of `^4.0.0`,
    matching the unified 3.x line.

## 1.0.9

### Patch Changes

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
- Updated dependencies
  - @oktis-works/cms@4.0.0

## 1.0.8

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
  - @oktis-works/cms@2.3.0

## 1.0.7

### Patch Changes

- Version bump only — no runtime change. Both bins (`okcms` and
  `create-okcms`) already pointed at `dist/index.js` in 1.0.6.

  This release did not fix the missing `okcms` binary in scaffolded projects.
  The real cause was `okcms init` writing `create-okcms: >=2.0.0 <3.0.0` (the
  CMS product version) for a wrapper published on the 1.x line, so the install
  aborted and no `node_modules/.bin/okcms` was linked. Fixed in
  `@oktis-works/cms@2.0.7` by anchoring the range on this package's own
  published version.

## 1.0.6

### Patch Changes

- Bump create-okcms to 1.0.5 with scaffold fix for devDependency
  
  - Scaffold now generates projects with create-okcms as devDependency (not @oktis-works/cms)
  - The okcms binary comes from create-okcms package

## 1.0.4

### Patch Changes

- 7c0f9fb: Update create-okcms CLI wrapper package
- 05e3cb7: Fix infinite recursion in create-okcms wrapper by resolving @oktis-works/cms via import.meta.resolve
- Updated dependencies [125d358]
- Updated dependencies [6f8e2ff]
  - @oktis-works/cms@2.0.4

## 1.0.3

### Patch Changes

- Fix infinite recursion: wrapper now resolves @oktis-works/cms via
  import.meta.resolve instead of shell PATH lookup; create-okcms <project>
  delegates to init, okcms <cmd> passthroughs correctly.

## 1.0.2

### Patch Changes

- Publish the wrapper under the unscoped name `create-okcms` (never under
  `@oktis-works/`), rebuild `dist/` from source in CI before publish, add the
  package to the build order and fix `bin` paths (`./dist/index.js`).

## 1.0.1

### Patch Changes

- Initial release of okcms CLI wrapper package
