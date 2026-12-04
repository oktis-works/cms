# @oktis-works/validation

## 3.0.2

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

## 3.0.1

### Minor Changes

- # Validation Shim for v3.0.0
  
  - Convert to compatibility shim re-exporting `@oktis-works/cms/sdk/validation`
  - Add peer dependency on `@oktis-works/cms ^3.0.0`
  - Remove internal validation implementations (moved to @oktis-works/cms)
  - Version frozen at 3.0.x line after 3.0.0
  - Deprecated in 3.0.1, removed in 3.1.0

## 3.0.1

### Patch Changes

- Updated dependencies
  - @oktis-works/cms@3.0.0

## 1.0.15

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

## 1.0.14

### Patch Changes

- Update CMS_VERSION to 2.2.5
  
  The CMS_VERSION constant is updated to match the product version 2.2.5. This is required for extension compatibility validation (plugins/themes check compatibility.okcms against this version).

## 1.0.13

### Patch Changes

- Support legacy `options` key (used by seeded core field groups) alongside canonical `choices` key in both server (`choice.ts`) and client (`client-validate.ts`) validation. Add regression test `choice.test.ts`.

## 1.0.12

### Patch Changes

- Sync CMS_VERSION constant to product version 2.2.4.
  
  The `CMS_VERSION` constant exported by `dist/compatibility.js` must match
  the root product version. This patch bumps the validation package and
  updates `compatibility.ts` so the published anchor stays in sync.

## 1.0.11

### Patch Changes

- Sync `CMS_VERSION` with product 2.2.3
  
  Every product bump changes the `CMS_VERSION` constant that this package publishes, so the anchor has to ship with the same release (see AGENTS.md §2). No other behaviour changes.

## 1.0.10

### Patch Changes

- Carry the `CMS_VERSION` of the 2.2.1 product release. This package is the only published carrier of the constant, so the product bump requires a patch release ahead of the version already on npm.

## 1.0.9

### Patch Changes

- Sync CMS_VERSION constant to product version 2.2.0. The validation package is the carrier of CMS_VERSION for all consumers.

## 1.0.8

### Patch Changes

- Carry the new CMS_VERSION matching the product release.

## 1.0.7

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

## 1.0.6

### Patch Changes

- Sync CMS_VERSION constant to product version 2.0.2

## 1.0.5

### Patch Changes

- Sync CMS_VERSION constant to product version 2.0.0.

## 1.0.4

### Patch Changes

- Sync CMS_VERSION constant to product version 2.0.0.

## 1.0.3

### Patch Changes

- 6d252fa: Re-sync `CMS_VERSION` to the product version 1.0.9 so the extension compatibility gate (`compatibility.okcms`, validated by the plugin loader and the theme renderer) matches the release the scaffolded projects are generated from.

## 1.0.2

### Patch Changes

- fix(release): apply gap corrections for v1.0.4 — remove duplicate test files (`.js` in favor of `.ts`), remove duplicate API route files (`index.js` in favor of `index.ts`), consolidate Vitest config to `vitest.config.ts`, migrate ESLint to Oxlint, remove tag-based publish trigger (publish only via PR merge to main), and align AGENTS.md with the PR-driven release flow.

## 1.0.1

### Patch Changes

- chore: v1.0.1 patch release

  - Add island hydration support to default theme (entry-client.tsx)
  - Theme default now fully supports hydration: 'islands' with client entry
  - No breaking changes, patch version bump for all packages

## 1.0.0

### Major Changes

- Replace legacy theme rendering with isolated React/Solid theme artifacts and a request-scoped Theme SDK bridge. Remove string templates, legacy theme migrations, implicit framework resolution, and public CMS signature output.

## 0.9.2

### Patch Changes

- Complete the tenant-scoped theme system correction, including secure preview, validated inheritance, atomic compiled artifacts, provider compatibility, and public rendering hardening.

## 0.9.1

### Patch Changes

- Release v0.42.2: fix publish workflow tag checkout, add theme-builder README with sourcemap docs, fix CI trigger-publish to use actual tag ref

## 0.9.0

### Minor Changes

- Add compiled React and Solid theme render engines.

  Themes can now declare `render.engine: "react" | "solid"` and export a
  server bundle that is built on the host by `okcms theme:build` (Vite SSR,
  `dist/theme-build.json` + `dist/server/entry.js`). Template themes keep the
  existing string-template path unchanged. `okcms dev` watches compiled themes
  and rebuilds them on save, while production deploys the host-built artifact.

## 0.8.2

### Patch Changes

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

## 0.8.1

### Patch Changes

- Complete the provider-aware migration lifecycle, CLI database workflows, generated MySQL and MariaDB assets, audit safeguards, and GPL-2.0-or-later licensing metadata.

## 0.8.0

### Minor Changes

- Unify standard and custom content fields across definitions, persistence, editing, validation, and theme delivery.

## 0.7.0

### Minor Changes

- 12d1963: Add patterns:register to the plugin permission catalog (editor patterns data plane, parity E4).

## 0.6.0

### Minor Changes

- feat(versioning): `CMS_VERSION` passa a ser a versão de PRODUTO, ancorada na raiz

  `CMS_VERSION` (a versão que `compatibility.okcms` de plugins/temas compara, que
  o scaffold grava nos manifestos e que o site expõe no
  `<meta name="generator">`) **não é mais a versão de `@oktis-works/validation`**.

  - Âncora de produto: o `version` do `package.json` da raiz (workspace privado
    `okcms`, nunca publicado — livre para carregar semântica de produto).
  - `bun run sync-version` deriva `CMS_VERSION` (const + arquivo raiz) dessa âncora;
    `prepare-publish.mjs` bloqueia release se `CMS_VERSION ≠ âncora` ou se a
    tag `vX.Y.Z` não bater com ela (a tag deixa de ser "só gatilho").
  - `@oktis-works/validation` volta a ser biblioteca independente, com a sua
    própria numeração — produto não mora dentro de uma lib publicada.

  ⚠️ **Migração (breaking em 0.x):** `CMS_VERSION` passa de `0.5.5` para a versão
  de produto (`0.12.0`). Extensões de TERCEIROS declarando `"okcms": "^0.5.5"`
  deixam de satisfazer `0.12.0` (caret trava o minor em 0.x) e serão rejeitadas
  nos gates de instalação/ativação — redeclare como `"okcms": "^0.12.0"` (ou a
  janela desejada). First-party já migrada: tema default (`^0.12.0`) e scaffold
  da CLI (deriva do `CMS_VERSION`).

## 0.5.5

No changes in this release.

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

- Release 0.3.0: `CMS_VERSION` is now `0.3.0` — the version `checkExtensionCompatibility`
  uses by default and that the plugin/theme scaffold writes to `compatibility.okcms`.
  Without republishing this package, a 0.3.0 CLI would keep validating extensions
  against 0.2.1.

## 0.2.0

### Minor Changes

- Release 0.2.0: `CMS_VERSION` passa a ser `0.2.0` — é a versão que `checkExtensionCompatibility` usa como default e que o scaffold grava em `compatibility.okcms` de plugin/tema. Sem republicar este pacote, a CLI 0.2.0 continuaria validando extensões contra 0.1.14.

## 0.1.11

### Patch Changes

- Log de start do admin com URL correta: `http://` no lugar de `https://` (o `@astrojs/node` calcula o protocolo com `server instanceof https.Server`, que sob Bun responde `true` até para `http.Server`) e sem a linha `network:` com IP interno de WSL. Deps internas publicadas como range `^X.Y.Z` em vez de pin exato — o consumidor resolve a versão atual via `bun update` sem cópias aninhadas stale (ex.: `api` preso em `database@0.1.3`) e dependentes não precisam ser republicados a cada patch.

## 0.1.9

### Patch Changes

- Corrige `okcms db:migrate` em banco fresco (erro `relation "migrations" does not exist`):

  - `ensureCoreSchema` (novo em `@oktis-works/database`): aplica o schema core **uma única vez**, detectado via `to_regclass` — o schema tem `CREATE POLICY` (não idempotente) e a tabela `migrations` tem FK para `tenants`, ou seja, num banco novo nada existia;
  - `resolveTenantId` (novo): traduz o `--tenant` (slug) para o UUID real de `tenants.slug`, criando o tenant `default` na primeira vez — antes o runner recebia a string `"default"` e quebraria com `invalid input syntax for type uuid`;
  - CLI: novo `prepareDb` (init + schema + tenant) nos comandos `db:migrate`, `db:rollback` e `db:status`;
  - NOTICEs 42701 do Postgres (colunas redundantes do próprio schema) suprimidos no bootstrap via `client_min_messages = warning`;
  - testes: `bootstrap.test.ts` com 7 cenários de banco fresco — 411 no total.

## 0.1.8

### Patch Changes

- Scaffold executável sem CLI global (corrige `okcms: command not found`):

  - `package.json` gerado ganha `scripts` (start, stop, status, doctor, migrate, backup) — npm/bun injetam `node_modules/.bin` no PATH, então `bun run migrate` / `npm run start` funcionam logo após o init;
  - next-steps do `init` imprime `npx okcms db:migrate` / `npx okcms start` / `npx okcms --help` (com alternativa `bun run`);
  - README: callout explicando a CLI local (npx/bunx + atalhos + `bun add -g` opcional), quickstart e blocos comandos com prefixo `npx`, aviso na tabela de comandos;
  - PLUGIN.md e THEME.md: blocos com `npx` + nota de CLI global;
  - testes: scripts do manifest, docs com `npx` e output do next-steps (404 no total).

## 0.1.7

### Patch Changes

- README do scaffold ganha seção **Produção** com os dois caminhos: pm2 (ecosystem.config.js com um processo por app, `pm2 startup/save/reload/logs`, worker com `WORKER_MODE=pm2` nativo) e Docker imutável (build do `apps/api/Dockerfile`, atualização/rollback por tag, migrate como passo de deploy), além de checklist de produção (NODE_ENV, JWT_SECRET, TLS, versões fixas, backup, Redis real, doctor).

## 0.1.6

### Patch Changes

- Scaffold gera documentação para o usuário final: `README.md` (visão do sistema, uso local e Docker, tabela de comandos, banco e conexão), `PLUGIN.md` (guia de desenvolvimento de plugins: manifest, hooks, fluxo create/instal/gestão, publicação) e `THEME.md` (temas: templates, engines css/scss/tailwind, build com isolamento, ativação). Arquivos não são sobrescritos em re-init.

## 0.1.5

### Patch Changes

- Scaffold para dev local completo: `@oktis-works/worker` nas dependências (filas/jobs) e `@oktis-works/cms` nas devDependencies (CLI fixada no projeto). `okcms start` agora sobe o worker junto (api + admin + web + worker; flag `--worker`/`-W`). Correção: o range das dependências passa a ser `^MAIOR.MENOR.0` em vez de `^versão-exata-do-CLI` — com apps independentes no changesets, a range exata quebrava o `install` com ETARGET quando CLI e apps não eram publicados juntos (caso do 0.1.4).

## 0.1.4

### Patch Changes

- Conexão com o banco com dois formatos à escolha do usuário: `DATABASE_URL` (tem precedência) ou variáveis separadas `DB_HOST/DB_PORT/DB_NAME/DB_USER/DB_PASSWORD`. `.env` é a fonte única de conexão — `okcms.config.json` deixou de ter bloco `database` (mantém só estrutura: nome, ports, storage, dirs). `okcms doctor` aceita os dois formatos (check `database` + `db-tcp`, agora também `mysql://`).

## 0.1.3

### Patch Changes

- Scaffold zero-config: `okcms init` agora gera o `package.json` do projeto com os apps do OkCMS (@oktis-works/api, admin, web) já como dependências na versão do CLI e instala tudo automaticamente (bun, com fallback para npm). `okcms update` passa a funcionar de imediato e o `okcms build` degrada com mensagem clara fora de workspaces (os apps vêm pré-compilados do npm).
