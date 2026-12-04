# ADR 0001: Adopt Modular Monolith Architecture

**Status:** Accepted
**Date:** 2026-12-03
**Decision:** D-01

## Context

The current codebase has 19 publishable artifacts across `apps/` and `packages/`:
- 4 apps: `api`, `admin`, `web`, `worker`
- 15 packages: `core`, `database`, `auth`, `config`, `validation`, `types`, `plugin-sdk`, `plugin-runtime`, `theme-sdk`, `theme-runtime`, `theme-builder`, `api-client`, `ui`, `cli`, `create-okcms`

Each has its own `package.json`, build pipeline, tests, changelog, and release process. This creates:
- Duplicated bootstrap, auth, CSP, tenant resolution, and SQL access across `apps/api` and `apps/web`
- 19 versions, 19 changelogs, 19 publish steps per release
- Cross-package import rules (AGENTS §6) that exist only because of the split
- Complex build order enforcement (19 targets)

## Decision

Collapse into a **modular monolith**: one deployable package (`@oktis-works/cms`), module boundaries as folders, not packages.

```
packages/
  cms/
    package.json                  # @oktis-works/cms — the only scoped publishable
    src/
      server/
        main.ts                   # okcms start / worker entry
        app.ts                    # ONE Hono app: API + web + admin + static
        bootstrap.ts              # config, db, cache, jobs, plugins, themes (once)
        config/                   # env parsing + validation
        db/                       # connection, migrations, schema, repositories
        http/                     # auth, csrf, cors, csp, rate-limit, trace, audit, errors
        modules/
          auth/ content/ content-types/ taxonomies/ fields/ media/ menus/
          comments/ users/ roles/ tenants/ settings/ themes/ plugins/
          webhooks/ audit/ builds/ metrics/ health/ docs/ hooks/ web/
        jobs/                     # pg-boss handlers (webhooks, builds, invalidation)
      admin/                      # Solid SPA (Vite root)
        index.html
        src/main.tsx router.tsx shell/ features/ components/ lib/ i18n/ ui/
        vite.config.ts
      cli/                        # commands, scaffold, deploy, theme/plugin builders
      sdk/                        # plugin API, theme API, field contract, shared types
  create-okcms/                   # unscoped wrapper; ONLY owner of the okcms bin
```

Only two permanent publishables:
1. `@oktis-works/cms` (scoped, contains everything)
2. `create-okcms` (unscoped, bin owner, stays on 1.x line)

`@oktis-works/validation` becomes a compatibility shim in 3.0.0, deprecated in 3.0.1, removed in 3.1.0 (D-11).

## Consequences

### Positive
- Single `bun run build` (2 steps: `tsc` + `vite`)
- Single `tsc --noEmit` typecheck
- Single test suite
- No cross-package import rules needed
- Module boundaries enforced by folder structure + cycle check (`madge` or `tsc` project references)
- One version, one changelog, one release

### Negative
- Larger initial package (~100k LOC in one package)
- Requires disciplined module boundaries (no circular deps)
- Plugin/theme authors must update import paths (codemod provided)

### Migration
- Phase F1 (3-4 weeks): Move modules in dependency order
- Internal re-export shims during transition
- Published validation shim for external consumers (D-11)
- Codemod for import path updates

## References
- V3.0.0-IMPLEMENTATION-PLAN.md §3.2, §3.7, §10 (F1)
- AGENTS.md §2 (versioning), §6 (cross-package imports), §15 (build invariants)