# OkCMS — v2.2.6 Remediation Plan

**Status:** implemented on `release/v2.2.6` — each stage landed as its own commit, and the
`guards` job in §9 fails the PR if a fixed defect returns.
**Branch:** `release/v2.2.6`, based on `main` at `0ba6167` (`chore(release): v2.2.5`).
**Product version:** `2.2.6` (root `package.json`, `CMS_VERSION`, both README titles).
**Carrier:** `@oktis-works/validation@1.0.15` — ahead of the registry, which still has `1.0.14`
(`CMS_VERSION = '2.2.5'`); the publish runs on merge to `main`.
**Language:** English-only, per `AGENTS.md` §7.

---

## 1. Why this plan exists

OkCMS must work in three distinct realities. Today the code is written for the first one
and merely *happens* to work in the other two, because all four application processes
resolve their environment by inheriting `process.cwd()` and guessing the rest.

| Reality | Who runs it | What must hold |
|---|---|---|
| **A — Monorepo** | the OkCMS developer | `bun run build`, `okcms start`, workspaces linked, theme sources in `themes/` |
| **B — Scaffolded project, development** | the end user, after `okcms init` | `bun install` from npm only, `okcms dev` boots api/admin/web/worker, themes build and render, plugins (including their admin components) work |
| **C — Scaffolded project, production** | the end user, on their own server | `okcms deploy` (docker blue/green, simple, or pm2) with pinned package versions, no network dependency at boot, media and themes survive deploys |

Reality A is the only one exercised by the current test suite. B and C are asserted by
documentation, not by an executable check — which is why regressions (the `create-okcms`
ETARGET incident, the `okcms: command not found` incident) reach users.

---

## 2. Root cause

**The project context is implicit and unmanaged.**

There is no single value that says "this is the project root". Instead:

- `packages/cli/src/start.ts` spawns the four apps without `cwd` and without
  `OKCMS_PROJECT_DIR` / `OKCMS_THEMES_DIR` / `OKCMS_PLUGINS_DIR` (lines 80, 82, 102, 106, 112).
- Each app re-derives the root from `process.cwd()`:
  - `packages/core/src/extensions/project-directories.ts:31` → `OKCMS_PROJECT_DIR ?? cwd`
  - `packages/config/src/index.ts:220` → `.env` from `join(process.cwd(), '.env')`
  - `apps/api/src/storage.ts:49`, `apps/worker/src/jobs/handlers.ts:27` → `UPLOAD_DIR ?? 'uploads'` (relative to cwd)
- When resolution fails, it **fails silently**:
  - `packages/cli/src/project-config.ts:44-47` returns `defaultProjectConfig()` when
    `okcms.config.json` is missing — no warning, no error.
  - `packages/core/src/extensions/project-directories.ts:44-46` falls back to
    `<projectDir>/themes` or `<projectDir>/plugins`.
  - `packages/cli/src/theme-dev.ts:42` skips any theme whose `render.engine` is not
    `react`/`solid` **silently** (`continue`), so a wrong root produces no watcher and no
    error message.

Consequence: any divergence between the CLI's cwd and the project root produces an app
serving a different `themes/`, a different `.env` (or none), and a different upload
directory — with no diagnostic. That is the mechanism behind intermittent
`render.engine: undefined` / blank-site / "theme watcher did not start" reports.

Passing `OKCMS_PROJECT_DIR` alone is **not** the fix; it removes one symptom of an
absent contract.

---

## 3. Defect register

Severity: **P0** blocks a reality, **P1** breaks a feature in at least one reality,
**P2** reliability/hygiene.

| ID | Sev | Defect | Evidence (verified on `main` @ `0ba6167`) | Realities | Stage |
|---|---|---|---|---|---|
| D-01 | P0 | Apps are spawned with no project context (`cwd`, `OKCMS_PROJECT_DIR`, `OKCMS_THEMES_DIR`, `OKCMS_PLUGINS_DIR`) | `packages/cli/src/start.ts:80,82,102,106,112` | B, C | 1 |
| D-02 | P1 | `startProject()` accepts no `cwd`; `okcms dev --cwd` is discarded when apps start | `start.ts:50` uses `process.cwd()`; `dev.ts` `hooks.startApps → startProject({})` | B | 1 |
| D-03 | P0 | Apps are launched with `bunx @oktis-works/*` instead of the locally installed binary — bypasses pinned versions, requires npm at boot | `start.ts:80-112`; `pm2.ts:41-77` (`ecosystem.config.js` template); `scaffold-docs.ts:209-212,516-519` | B, C | 2 |
| D-04 | P0 | Theme watchers start twice in `okcms dev` (once in `dev.ts`, once inside `start.ts` when `NODE_ENV !== 'production'`) → two concurrent builds writing the same `dist/theme-build.json` | `start.ts:60-70`; `dev.ts` stage 3 (`hooks.startThemeWatchers`) | B | 4 |
| D-05 | P1 | Context resolution degrades silently (missing config → defaults; missing env → cwd fallback) | `project-config.ts:44-47`; `project-directories.ts:44-46` | A, B, C | 1 |
| D-06 | P1 | `UPLOAD_DIR` defaults to `'uploads'` (cwd-relative) in api/worker, while project config and Docker use `.data/storage` → media lands in two different places | `apps/api/src/storage.ts:49`; `apps/worker/src/jobs/handlers.ts:27`; `project-config.ts:30`; `assets.ts:98` | B, C | 1 |
| D-07 | P1 | Scaffolded project does not declare its own theme toolchain; the CLI imports `@oktis-works/theme-builder` at runtime and the default theme needs `@oktis-works/theme-sdk` → works only by npm/bun hoisting | `scaffold.ts` `APP_PACKAGES`; `theme-dev.ts:41`; `theme-build.ts:12-13`; `themes/default/package.json` | B, C | 3 |
| D-08 | P0 | Plugin admin components cannot load in a scaffolded project: the admin is published **pre-built**, and the loader imports a Vite alias (`@/plugins/...`) that only exists in the monorepo dev server | `apps/admin/astro.config.mjs:21`; `apps/admin/src/ext/slots.tsx:44`; built artifact `apps/admin/dist/client/_astro/slots.CvU1a3R5.js` still contains `import(n)` with the `@/plugins/...` literal; `apps/admin/package.json` ships `bin`+`dist` only; consumers `field-builder/PluginFieldConfig.tsx:27`, `content/PluginFieldRenderer.tsx:34` | B, C | 5 |
| D-09 | P2 | `okcms start` never notices a dead child: no `exit` handler, no exit-code aggregation, hangs forever | `start.ts` `spawnApp` (`error` only) + `await new Promise(() => {})` | A, B | 6 |
| D-10 | P2 | Per-role env is incomplete: admin/web get no `PUBLIC_ADMIN_URL`, worker gets only `mediaEnv`, `NODE_ENV` never set explicitly | `start.ts:99-112`; consumer `apps/web/src/index.ts:277` (preview CSP) | B | 1 |
| D-11 | P1 | `scripts/validate-app-ranges.mjs` exists but is not wired into CI, although `AGENTS.md` §2.9 calls it a CI gate → the range regression class is unguarded | `scripts/validate-app-ranges.mjs`; `.github/workflows/ci.yml:333` (only `check-changelog-and-changeset`) | B, C | 9 |
| D-12 | P2 | Version policy vs. practice: product `2.2.5` but CLI `2.2.10`, while `AGENTS.md` §2.11 states the CLI is released in lockstep; `README.pt-BR.md` title still says `v1.0.4` | `package.json`; `packages/cli/package.json`; `README.pt-BR.md:3` | release | 7 |
| D-13 | P2 | Hardcoded cross-package ranges in `apps/web` (`core ^1.0.22`, `theme-runtime ^1.0.15`, `database ^1.0.4`, `config ^3.1.0`, `types ^1.0.3`) drift from the release; only `workspace:*` entries are rewritten at publish | `apps/web/package.json`; `scripts/prepare-publish.mjs:252` | A, B, C | 7 |
| D-14 | P1 | Documentation asserts behaviour the code does not have (project-root `vite.config.ts` with `@/plugins` alias; plugin component loading) | `AGENTS.md` §2.9; `apps/admin/src/ext/slots.tsx:18`; `PLUGIN.md:55` | docs | 8 |
| D-15 | — | `okcms update` (upgrading an already-downloaded project) has not been audited; it is the highest-risk long-term path for reality C | not audited | C | 0 (audit) |
| D-16 | — | Docker reality C not executed: `themes/` + `plugins/` bind mounts shadowing image contents, `--production` install vs. theme build devDeps, blue/green swap | not audited | C | 0 (audit) |
| D-17 | P0 | The publish gate compared `HEAD~1` against `HEAD` on a depth-1 checkout: git exited 128, the error was swallowed by `2>/dev/null \|\| true`, and every release after 2.2.3 was skipped while the job reported success | `.github/workflows/publish-on-merge.yml`; run `46911326539`; npm stayed at `@oktis-works/cms@2.2.3` | release | 10 |
| D-18 | P0 | The publish verification step had a bash syntax error (`'${found:-<ausente>}'`): it exited 2 before verifying anything, failing `publish-packages` and skipping `publish-apps` even after every package was published | `.github/workflows/publish.yml:135,248`; run `46918008827` | release | 10 |

D-15 and D-16 are **open questions**, not confirmed defects. They are listed so nobody reads
"all defects fixed" into a release that never exercised them.

---

## 4. Stages

Ten stages: **one audit**, **eight remediation**, **one gate**. Stages are independent
enough to land as separate PRs, but the order below is the intended one; stages 1 and 2
land together because they touch the same spawn path.

### Stage 0 — Executable matrix of the three realities (audit as code)

**Goal:** replace "I read the code" with "I ran all three realities", and make it repeatable.

**Changes**
- New `scripts/realities-matrix.mjs`, three scenarios, machine-readable output in
  `.e2e-logs/realities-<timestamp>.json`:
  - `A` — monorepo: `bun run build`, `okcms start`, poll `GET /health` on api (:3000),
    web (:3001), admin (:3011), assert worker process alive, then `okcms stop`.
  - `B` — scaffolded: temp dir → `okcms init <name> --lang en` → `bun install` in the
    project → `okcms dev --yes --email/--name/--password` → poll the three `/health`
    endpoints → assert exactly one theme watcher log line per React/Solid theme →
    assert `/api/v1/field-types` returns the mermaid field → open the admin field config
    and assert the plugin component mounts (not the textarea fallback) →
    `okcms db:status`.
  - `C` — production: copy the B project → `docker compose -p okcms-<id>-app -f
    docker-compose.app.yml up -d --build` → poll health → restart → poll again →
    assert media written to the storage volume survives → `down`.
- Each scenario writes named failures (`D-xx`) so the report maps to this document.
- Scenario C is skipped with a loud reason when Docker is unavailable (never silently).

**Acceptance**
- Running it on `main` today reproduces at least D-01/D-03/D-04/D-07/D-08/D-09 in B and
  C, and records them in the JSON report.
- After stages 1–6, all three scenarios pass.

**Effort:** 1.5–2 days (Docker scenario is the bulk).
**Risk:** low — additive script, no production code.

---

### Stage 1 — Project context contract

**Goal:** one place decides the project root, and every process receives it explicitly.
No resolution path may fall back silently.

**Changes**
- New `packages/cli/src/project-context.ts`:
  - `resolveProjectRoot({ cwd?, flag? })` → `flag` → `OKCMS_PROJECT_DIR` → `cwd`.
  - `projectEnv(root, config)` → `{ OKCMS_PROJECT_DIR, OKCMS_THEMES_DIR, OKCMS_PLUGINS_DIR,
    UPLOAD_DIR, NODE_ENV, PUBLIC_API_URL, PUBLIC_WEB_URL, PUBLIC_ADMIN_URL, PORT, … }`.
  - Throws when `root/okcms.config.json` is absent **and** `root/package.json` lists an
    `@oktis-works/*` dependency (i.e. this really is a scaffolded project, not a stray dir).
- `packages/cli/src/start.ts`
  - `spawnApp(label, command, args, env, cwd)`; always pass `cwd: root` and the full env.
  - `startProject({ cwd?, themeWatchers? })`; remove the duplicated `onlyApi` branch.
- `packages/cli/src/dev.ts` → pass its `cwd` into `startProject` (fixes D-02).
- `packages/config/src/index.ts:220` → `.env` from `OKCMS_PROJECT_DIR ?? cwd`.
- `apps/api/src/storage.ts:49` and `apps/worker/src/jobs/handlers.ts:27` → default
  `.data/storage` resolved against `OKCMS_PROJECT_DIR ?? cwd` (fixes D-06).
- `packages/cli/src/project-config.ts` → when the config file is missing, log the resolved
  path once (`[config] okcms.config.json not found at <path> — using defaults`).
- `packages/core/src/extensions/project-directories.ts` → keep precedence, but expose the
  resolved directory for a single startup log line per process (visibility, not new logic).

**Acceptance**
- New `packages/cli/src/project-context.test.ts`: matrix of `{flag, env, cwd}` including
  "cwd is a subdirectory", "cwd is the monorepo root while the project lives elsewhere",
  and "config missing in a scaffolded project throws".
- `apps/web` health check reports the same resolved `themesRoot` from any cwd.
- No call site in `start.ts` builds a child env by hand.

**Effort:** 1 day. **Risk:** medium — touches the spawn path of all four apps; mitigated by
defaulting `cwd` to today's behaviour and by Stage 0 scenario A.

---

### Stage 2 — Local runner instead of `bunx`

**Goal:** `okcms start` and pm2 run the versions the project installed. No registry access
at boot.

**Changes**
- New `packages/cli/src/app-command.ts`:
  - `resolveAppCommand(root, pkg)` → local `node_modules/.bin/<bin>` if present; else
    resolve the package entry from `node_modules/<pkg>/package.json` and run it with
    `bun` (preferred) or `process.execPath`; `bunx` only as an explicit last resort that
    logs a warning and says why.
- `packages/cli/src/start.ts` → use `resolveAppCommand`.
- `packages/cli/src/pm2.ts` → the generated `ecosystem.config.js` resolves each app through
  `require.resolve('<pkg>/package.json')` + `dirname` + `main`, falling back to `bunx`
  with a comment explaining the trade-off.
- `packages/cli/src/scaffold-docs.ts:209-212,516-519` → update the snippets.

**Acceptance**
- `okcms start` works with the registry unreachable and `node_modules` present.
- Guard test (`app-command.test.ts`): no runtime app-launch path executes `bunx` when a
  local install exists; `grep`-style assertion over `start.ts`/`pm2.ts` templates.
- Stage 0 scenario B passes with `npm_config_offline=true`.

**Effort:** 0.5 day. **Risk:** low-medium — Windows `.cmd` shims for `node_modules/.bin`;
handle by preferring the resolved entry + runtime over the shim when the platform is Windows.

---

### Stage 3 — The scaffold declares its own build toolchain

**Goal:** reality B/C do not depend on npm/bun hoisting of the CLI's transitive deps.

**Changes**
- `packages/cli/src/scaffold.ts` → add to `APP_PACKAGES`:
  `@oktis-works/theme-builder`, `@oktis-works/theme-runtime`, `@oktis-works/theme-sdk`;
  write them into `dependencies` with their own resolved ranges (never the product range).
- `packages/cli/scripts/generate-versions.mjs` → add the three to `TARGETS`; regenerate
  `src/generated/app-versions.ts`.
- `validateScaffold()` → require the three entries.
- `packages/cli/src/scaffold.test.ts` → assert each is present with a range anchored on its
  own published version (same shape as the existing `create-okcms` assertion).

**Acceptance**
- A fresh scaffolded project shows the three packages in its `package.json`.
- `okcms theme:build --name default` works with an isolated install
  (`npm install --install-strategy=nested`) where hoisting cannot save us.

**Effort:** 0.5 day. **Risk:** low — additive ranges; the only trap is reusing
`appRanges['@oktis-works/cms']`, which must not happen.

---

### Stage 4 — One owner for the theme watchers

**Goal:** exactly one build/watch pipeline per theme in `okcms dev`.

**Changes**
- `startProject({ themeWatchers: false })` when invoked from `dev`; `start` keeps watching
  only when it is the entry point (`okcms start` standalone).
- `dev.ts` remains the single owner (it starts watchers *before* the DB prepare step, which
  the theme synchronization depends on).

**Acceptance**
- Stage 0 scenario B asserts exactly one `[theme:dev] watching <theme>` line and one
  `dist/theme-build.json` writer; `buildId` is stable across 30s with no source change.

**Effort:** 0.25 day. **Risk:** low.

---

### Stage 5 — Plugin admin components in a scaffolded project (confirmed design gap)

**Confirmed, not suspected.** The generated admin client bundle
(`apps/admin/dist/client/_astro/slots.CvU1a3R5.js`) still contains:

```js
async function I(e, t) {
  let n = F(e, t);                       // → "@/plugins/<plugin>/admin/components/X.tsx"
  try { return await b(import(n), []) }  // bare specifier, resolved by the browser
  catch (t) { throw Error(`Failed to load plugin component ...`) }
}
```

There is no Vite server and no `resolve.alias` in a published Astro build, so the import
throws and `PluginComponentHost` renders the fallback `⚙ componentId`. In the monorepo this
works only because `apps/admin/astro.config.mjs:21` aliases `@/plugins` for `astro dev`.
Affected consumers: field-type config (`field-builder/PluginFieldConfig.tsx:27`), field
renderer (`content/PluginFieldRenderer.tsx:34`), and every extension slot.

**Options**

| Option | How | Cost | Verdict |
|---|---|---|---|
| **A** Ship admin sources and build per project | `files` includes `src`; `okcms init` adds an admin build step | Admin build is minutes long and needs the full Astro/Solid toolchain in the user's project; breaks `okcms update` determinism | Reject |
| **B** Runtime ESM loaded by URL | Plugin ships a prebuilt admin bundle; API serves it; admin imports `https://…/plugin-admin/<plugin>/<file>.js` | Needs a plugin build step + shared Solid runtime + CSP update | **Recommended** |
| **C** Drop the feature | Remove slot rendering, keep built-in plugin pages | Cheapest, but removes a documented capability (`PLUGIN.md` §4.1/§4.2) | Only if B slips |

**Changes for option B**
- `okcms plugin:build <name>` (new CLI command) → bundles `plugins/<name>/admin/**` to ESM
  in `plugins/<name>/dist/admin/**`, with `solid-js`/`react` externalized and mapped to the
  admin's own runtime (import map served by the admin).
- Manifest: keep `adminComponentPath` as the **source** reference; add
  `adminBundle: "dist/admin/index.js"` (optional, required to render at runtime).
- API: serve `GET /api/v1/plugins/:name/admin/*` from `resolveExtensionDirectory('plugin')`
  with the same tenant and traversal guards as existing plugin assets.
- `apps/admin/src/ext/slots.tsx` → `loadPluginComponent` resolves an absolute URL
  (`PUBLIC_API_URL` + path) and calls `import(url)`; the alias branch is kept **only** for
  `import.meta.env.DEV` so monorepo development does not regress.
- Extend the admin CSP (`connect-src`/`script-src`) to the API origin for plugin bundles.
- Fallback stays as today (visible `⚙ componentId` with the error in `title`), plus a
  one-line reason in the console that names the resolved URL.

**Acceptance**
- Stage 0 scenarios B and C: the mermaid field renders `MermaidField` (config) and
  `MermaidFieldRenderer` (content) in a scaffolded project with **no admin rebuild**.
- `plugins/editor-slot-example` renders its block component.
- Monorepo scenario A still renders through the dev alias.

**Effort:** 2–3 days. **Risk:** medium-high — bundle sharing of `solid-js`, CSP, and cache
invalidation when a plugin is reinstalled. Stage 8 must correct `AGENTS.md` §2.9 in the same
PR, otherwise documentation keeps promising the unimplementable alias.

---

### Stage 6 — `okcms start` resilience

**Goal:** a dying child is visible and fatal, not a silent hang.

**Changes**
- `spawnApp` listens for `exit`; records code/signal; on any unexpected exit, logs which app
  died, terminates the siblings (`SIGTERM`, then `SIGKILL` after a grace period) and exits
  with a non-zero aggregated code.
- Optional `--restart=always` for `okcms start` used in production-like smoke tests.

**Acceptance**
- Killing the api process makes `okcms start` exit non-zero within 5s with a message naming
  `api`; `okcms stop` still cleans the pid file.

**Effort:** 0.5 day. **Risk:** low.

---

### Stage 7 — Version and release hygiene

**Changes**
- Resolve D-12: decide and enforce. Either the CLI is lockstep with the product
  (`AGENTS.md` §2.11) or the policy changes — the two must stop disagreeing. If lockstep is
  kept, `bun run version-packages` must set `packages/cli/package.json` to the product
  version, and the changeset for a product bump must include the CLI.
- `README.pt-BR.md:3` title → `# OkCMS v<product>` and add it to `scripts/sync-version.mjs`
  anchors so it cannot drift again.
- `apps/web/package.json` → replace the five hardcoded ranges with `workspace:*`
  (`prepare-publish.mjs` already rewrites them at publish time).
- Per `AGENTS.md` §2: before the 2.2.6 release, verify `npm view @oktis-works/validation
  version` is behind `packages/validation/package.json` and that
  `packages/cli/CHANGELOG.md` has no `## 2.2.6` entry yet.

**Acceptance**
- `bun run sync-version` validates four anchors (root `CMS_VERSION`, `compatibility.ts`,
  `README.md`, `README.pt-BR.md`).
- `prepare-publish.mjs` reports zero hardcoded ranges left for `apps/web`.

**Effort:** 0.5 day. **Risk:** medium — changing the published `apps/web` dependency shape
affects consumers; validate in Stage 0 scenario B before merging.

---

### Stage 8 — Documentation and contract alignment

**Changes**
- `AGENTS.md` §2.9: remove the claim that `okcms init` writes a project-root `vite.config.ts`
  with a `@/plugins` alias, or replace it with the mechanism actually shipped in Stage 5.
- `apps/admin/src/ext/slots.tsx` header comment (lines 10-19, 44-46) → describe the real
  resolution (dev alias vs. runtime URL).
- `PLUGIN.md` §4.1/§4.2 and `docs/plugin-development.md` → document `adminBundle` and the
  `okcms plugin:build` step.
- `THEME.md` → document the project context contract (`OKCMS_PROJECT_DIR` and friends) as a
  user-facing guarantee.

**Acceptance**
- No statement in the docs contradicts the shipped code for the three realities; each claim
  is either linked to a Stage 0 scenario or removed.

**Effort:** 0.5 day. **Risk:** low.

---

### Stage 9 — Close the gates

**Changes**
- `.github/workflows/ci.yml`:
  - job `validate-app-ranges` → scaffold into a temp dir, then
    `node scripts/validate-app-ranges.mjs <project>` (fixes D-11).
  - job `realities-matrix` → scenario A always; scenario B when a Postgres service is
    available; scenario C on `release/**` and `main` (Docker present on the runner).
  - extend `check-changelog-and-changeset` to also fail on a `README.pt-BR.md` title
    mismatch (or fold it into `sync-version` validate mode).
- New guard test `packages/cli/src/runtime-guards.test.ts`:
  - no `bunx` in app-launch paths;
  - no `process.cwd()` used to resolve the project root outside `project-context.ts`;
  - `APP_PACKAGES` contains the theme toolchain.

**Acceptance**
- A deliberate regression (re-introducing `bunx`, or dropping `theme-builder` from
  `APP_PACKAGES`) fails CI with a message that names the rule.

**Effort:** 0.5–1 day. **Risk:** low; watch CI runtime cost (cap Docker scenario duration
with `timeout-minutes`).

---

### Stage 10 — Release pipeline (not in the original plan; discovered while recovering 2.2.5)

**Defects:** D-17, D-18. Two independent bugs in the same commit (`1cc4c08`) meant releases 2.2.4
and 2.2.5 never reached npm while every run looked green.

**Changes (implemented)**
- `publish-on-merge.yml`: the version gate is gone. Every merged PR dispatches the publish;
  `publish.yml` is idempotent (it skips every version already in the registry) and verifies the
  final state, so a docs-only merge publishes nothing and costs only CI minutes. The payload now
  records the merge commit SHA.
- `publish.yml`: the mismatch message closes the parameter expansion, so both verification steps
  parse (`bash -n` clean). The publish verified `@oktis-works/cms@2.2.10`,
  `@oktis-works/validation@1.0.14` (`CMS_VERSION = '2.2.5'`), `core`, `config`, `theme-builder`,
  `theme-runtime` and `theme-sdk` on the recovery dispatch; `web`, `api` and `admin` are published
  by this release.

**Rule:** never gate a publish on a comparison that can fail silently. If a gate returns, it must
use `pull_request.base.sha` / `merge_commit_sha`, fetch those SHAs explicitly, and fail the job
when the comparison cannot be performed.

**Known limitation:** `RELEASE_PR_TOKEN` is not configured, so the automated release PR is created
by `github-actions[bot]` and its CI run does not start on its own (GitHub does not trigger
workflows from events created with `GITHUB_TOKEN`). A human push to the release branch starts CI.
Configuring the secret removes the manual step.

---

## 5. Execution order and dependencies

```
Stage 0 (audit)  ──►  Stage 1 (context) ──► Stage 2 (runner) ──► Stage 6 (resilience)
                        │
                        ├─► Stage 3 (toolchain) ──► Stage 4 (watchers)
                        │
                        └─► Stage 5 (plugin admin) ──► Stage 8 (docs)
Stage 7 (versions) independent ──► Stage 9 (gates) last, after everything is green
```

- Stages 1+2 must land together (same spawn path).
- Stage 5 depends on Stage 1 only for the `resolveExtensionDirectory` contract.
- Stage 9 must be last; wiring gates before fixing turns CI red for reasons unrelated to
  the PR being reviewed.

**Total estimate:** 8–11 working days, dominated by Stage 0 (Docker scenario) and Stage 5.

---

## 6. Definition of done for v2.2.6

1. `scripts/realities-matrix.mjs` passes A, B and C on a clean checkout.
2. No app is ever launched through `bunx` when a local install exists.
3. Killing any app makes `okcms start` exit non-zero with the app named.
4. A scaffolded project's `package.json` lists its theme toolchain with independently
   anchored ranges, and its admin renders a plugin field component without a rebuild.
5. Exactly one theme watcher per theme in `okcms dev`.
6. `UPLOAD_DIR`, `themes`/`plugins` and `.env` resolve identically from any cwd.
7. Version anchors agree (`sync-version` validates four files), and
   `npm view @oktis-works/validation version` is behind the local package version.
8. CI fails if any of 1–7 regresses.

---

## 7. Release mechanics for this branch

The whole plan landed here, in one release branch, with a single changeset covering every package
it touches (`@oktis-works/cms` minor; api, admin, worker, web, config, validation and
`create-okcms` patch). `bun run version-packages` bumped the packages and wrote the CHANGELOGs;
the product version was bumped to `2.2.6` and `sync-version` propagated it to four anchors
(`CMS_VERSION` file, `compatibility.ts`, `README.md`, `README.pt-BR.md`).

Local gates before the push: `bun run build`, `bun run test:run` (149 files / 1460 tests),
`bun run typecheck`, `bun run lint` (0 errors), `check:api-drift`, `audit:contracts`,
`check:provider-matrix`, `check:theme-compat`, `check:i18n`, `check:changelog-and-changeset`.

After the merge, confirm on npm: `@oktis-works/validation@1.0.15` present and its
`dist/compatibility.js` exporting `CMS_VERSION = '2.2.6'`; `web@1.0.17`, `api@1.0.14` and
`admin@1.1.4` present (they are the three that were blocked by D-18).

---

## 8. Known unknowns (do not claim these are fixed)

- `D-15` — `okcms update`: how a downloaded project upgrades packages, themes, plugins and
  migrations without breaking. Not audited.
- `D-16` — the Docker production image: `themes/` and `plugins/` bind mounts shadowing image
  contents, `bun install --production` vs. theme build devDependencies, blue/green swap and
  nginx upstream rewrite. Not executed.
- Worker/BullMQ, migrations acceptance (`postgres-upgrade-acceptance.mjs`), multi-tenant RLS
  and admin i18n were not exercised while producing this plan.

Stage 0 exists precisely so that the next audit is a command, not a reading exercise.
