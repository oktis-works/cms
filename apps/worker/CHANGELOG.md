# @oktis-works/worker

## 0.8.26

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
  - @oktis-works/core@1.0.23

## 0.8.25

### Patch Changes

- Use the shared config instance on boot so the worker reads the same JWT_KEYS/config as the API process.
- Updated dependencies
- Updated dependencies
  - @oktis-works/config@3.0.0
  - @oktis-works/core@1.0.15
  - @oktis-works/database@1.0.3

## 0.8.24

### Patch Changes

- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @oktis-works/config@2.0.0
  - @oktis-works/core@1.0.9
  - @oktis-works/database@1.0.0

## 0.8.23

### Patch Changes

- fix(release): apply gap corrections for v1.0.4 — remove duplicate test files (`.js` in favor of `.ts`), remove duplicate API route files (`index.js` in favor of `index.ts`), consolidate Vitest config to `vitest.config.ts`, migrate ESLint to Oxlint, remove tag-based publish trigger (publish only via PR merge to main), and align AGENTS.md with the PR-driven release flow.
- Updated dependencies
  - @oktis-works/types@1.0.3
  - @oktis-works/config@1.0.2
  - @oktis-works/database@0.16.10
  - @oktis-works/core@1.0.4

## 0.8.22

### Patch Changes

- chore: v1.0.1 patch release

  - Add island hydration support to default theme (entry-client.tsx)
  - Theme default now fully supports hydration: 'islands' with client entry
  - No breaking changes, patch version bump for all packages
- Updated dependencies
  - @oktis-works/config@1.0.1
  - @oktis-works/core@1.0.1
  - @oktis-works/database@0.16.7
  - @oktis-works/types@1.0.1

## 0.8.21

### Patch Changes

- Updated dependencies
  - @oktis-works/config@1.0.0
  - @oktis-works/core@1.0.0
  - @oktis-works/types@1.0.0
  - @oktis-works/database@0.16.6

## 0.8.20

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.20.0

## 0.8.19

### Patch Changes

- Updated dependencies
  - @oktis-works/types@0.11.0
  - @oktis-works/core@0.19.0
  - @oktis-works/config@0.7.2
  - @oktis-works/database@0.16.3

## 0.8.18

### Patch Changes

- Fix tenant context establishment during bootstrap and rate-limit store initialization

  - Establish default tenant context in core bootstrap before syncing plugins
  - Establish default tenant context in API and Worker entry points after bootstrap
  - Fix rate-limit store to always return valid MemoryStore fallback when Redis unavailable
  - Replace @ts-ignore with @ts-expect-error in rate-limit middleware
- Updated dependencies
  - @oktis-works/core@0.18.2

## 0.8.17

### Patch Changes

- Security remediation follow-up fixes:

  - database: confirm `ON DUPLICATE KEY UPDATE` upserts on MySQL/MariaDB by re-selecting the affected row and returning real affected counts.
  - plugin-runtime: export `validateManifestV2` so the web renderer can validate parent theme manifests.
  - worker: upgrade sharp to `^0.35.5` (libvips/libheif/librsvg CVEs) and handle sharp >= 0.35 reporting AVIF inputs as `heif` (guarded by `mediaType`).
  - ui: bump solid-js to 1.9.18 (seroval deserialization CVEs).
- Updated dependencies
- Updated dependencies
  - @oktis-works/config@0.7.0
  - @oktis-works/core@0.18.0
  - @oktis-works/database@0.16.1

## 0.8.16

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.17.0
  - @oktis-works/database@0.16.0

## 0.8.15

### Patch Changes

- Updated dependencies
  - @oktis-works/config@0.6.6
  - @oktis-works/core@0.16.0
  - @oktis-works/database@0.15.0
  - @oktis-works/types@0.10.0

## 0.8.14

### Patch Changes

- Fix worker jobs failing with "Database connection not initialized"

  The worker process relied solely on `@oktis-works/core` bootstrap to initialize
  the database connection via `createConnection()`. When the worker was launched
  via `bunx` (as `okcms start` does), nested `node_modules` could create a
  separate copy of `@oktis-works/database`, so `getConnection()` in job handlers
  saw `_sql === null` and threw `invalid input syntax for type uuid: """`.

  The worker now calls `createConnection(config.database)` explicitly after
  bootstrap, ensuring the DB connection is active before any job handler runs.

## 0.8.13

### Patch Changes

- Complete the provider-aware migration lifecycle, CLI database workflows, generated MySQL and MariaDB assets, audit safeguards, and GPL-2.0-or-later licensing metadata.
- Updated dependencies
  - @oktis-works/config@0.6.5
  - @oktis-works/core@0.15.1
  - @oktis-works/database@0.14.3
  - @oktis-works/types@0.9.4

## 0.8.12

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.15.0
  - @oktis-works/database@0.14.2
  - @oktis-works/types@0.9.3

## 0.8.11

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.14.0

## 0.8.10

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.13.0

## 0.8.9

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.12.0

## 0.8.8

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.14.0
  - @oktis-works/core@0.11.5

## 0.8.7

### Patch Changes

- Updated dependencies
  - @oktis-works/database@0.13.0
  - @oktis-works/core@0.11.3

## 0.8.5

### Patch Changes

- Updated dependencies
- Updated dependencies
  - @oktis-works/core@0.11.0
  - @oktis-works/database@0.12.0

## 0.8.4

### Patch Changes

- Updated dependencies [641e556]
  - @oktis-works/database@0.11.0
  - @oktis-works/core@0.10.3

## 0.8.3

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.10.0
  - @oktis-works/database@0.10.0

## 0.8.2

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.9.0
  - @oktis-works/database@0.9.0

## 0.8.1

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.8.0

## 0.8.0

### Minor Changes

- WordPress-parity items 12 and 19: mail.deliver handler (outbox transport with MAIL_TRANSPORT, default 'log') on the new `mails` queue, and hardened webhook deliveries — HMAC signing with the newest active secret version (X-Webhook-Secret-Version) and dead-letter recording for exhausted deliveries.

### Patch Changes

- Updated dependencies [12d1963]
- Updated dependencies [12d1963]
- Updated dependencies
  - @oktis-works/core@0.7.0
  - @oktis-works/types@0.9.0
  - @oktis-works/database@0.8.0
  - @oktis-works/config@0.6.4

## 0.7.4

### Patch Changes

- Updated dependencies
  - @oktis-works/core@0.6.0
  - @oktis-works/types@0.8.0
  - @oktis-works/config@0.6.3
  - @oktis-works/database@0.7.1

## 0.7.3

### Patch Changes

- Updated dependencies
  - @oktis-works/types@0.7.0
  - @oktis-works/database@0.7.0
  - @oktis-works/config@0.6.2
  - @oktis-works/core@0.5.15

## 0.7.2

### Patch Changes

- Updated dependencies
  - @oktis-works/types@0.6.0
  - @oktis-works/database@0.6.0
  - @oktis-works/config@0.6.1
  - @oktis-works/core@0.5.14

## 0.7.1

### Patch Changes

- Updated dependencies [3da0733]
  - @oktis-works/config@0.6.0
  - @oktis-works/core@0.5.13
  - @oktis-works/database@0.5.8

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

## 0.2.0

### Patch Changes

- Updated dependencies []:
  - @oktis-works/config@0.2.0
  - @oktis-works/core@0.2.0
  - @oktis-works/database@0.2.0
  - @oktis-works/types@0.2.0

## 0.1.7

### Patch Changes

- Fases A–D do TODO: publisher real nas rotas de conteúdo (publish/unpublish com revisions + eventBus + cache), QueueProducer no core com degradação silenciosa (fila opcional), processamento real de mídia com sharp e build Docker real no worker, renderização real do site público (templates do tema + settings), design-system Solid no @oktis-works/ui (Button/Input/Select/Card/Badge/Modal/Toast/Table/Pagination) consumido pelo admin, fluxo de auth híbrido completo (tokens no body + cookies HttpOnly) e limpeza de legado (rota /me duplicada, stub de validação).
- Updated dependencies []:
  - @oktis-works/core@0.1.14
  - @oktis-works/config@0.1.14
  - @oktis-works/database@0.1.14
  - @oktis-works/types@0.1.14

## 0.1.6

### Patch Changes

- Updated dependencies []:
  - @oktis-works/config@0.1.13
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
  - @oktis-works/core@0.1.12
  - @oktis-works/types@0.1.12
  - @oktis-works/config@0.1.12

## 0.1.4

### Patch Changes

- Log de start do admin com URL correta: `http://` no lugar de `https://` (o `@astrojs/node` calcula o protocolo com `server instanceof https.Server`, que sob Bun responde `true` até para `http.Server`) e sem a linha `network:` com IP interno de WSL. Deps internas publicadas como range `^X.Y.Z` em vez de pin exato — o consumidor resolve a versão atual via `bun update` sem cópias aninhadas stale (ex.: `api` preso em `database@0.1.3`) e dependentes não precisam ser republicados a cada patch.
- Updated dependencies []:
  - @oktis-works/core@0.1.11
  - @oktis-works/types@0.1.11
  - @oktis-works/config@0.1.11
  - @oktis-works/database@0.1.11

## 0.1.3

### Patch Changes

- Scaffold zero-config: `okcms init` agora gera o `package.json` do projeto com os apps do OkCMS (@oktis-works/api, admin, web) já como dependências na versão do CLI e instala tudo automaticamente (bun, com fallback para npm). `okcms update` passa a funcionar de imediato e o `okcms build` degrada com mensagem clara fora de workspaces (os apps vêm pré-compilados do npm).
- Updated dependencies []:
  - @oktis-works/core@0.1.3
  - @oktis-works/types@0.1.3
  - @oktis-works/config@0.1.3
  - @oktis-works/database@0.1.3
