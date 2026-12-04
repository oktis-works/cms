# ADR 0007: Deploy Artifacts as Files, Not TypeScript String Constants

**Status:** Accepted
**Date:** 2026-12-03
**Decision:** D-07

## Context

Current deploy artifacts are **TypeScript string constants** in:
- `packages/cli/src/assets.ts` (1,002 LOC): Dockerfile, entrypoint.sh, .dockerignore, docker-compose.infra.yml, docker-compose.deploy.yml, docker-compose.app.yml, nginx template
- `packages/cli/src/generated/theme-assets.ts` (2,400 LOC): theme builder assets

These are written to user projects during `okcms init`. Mirrors exist in `infrastructure/**` and `docker/` requiring a CI gate (`sync-infrastructure.ts` + `git diff --exit-code`) to prevent drift.

## Decision

**Deploy artifacts become files, not string constants.**

### New Structure
```
infrastructure/
  docker/
    Dockerfile              # production build (from assets.ts)
    entrypoint.sh           # identical to docker/entrypoint.sh
    .dockerignore
  docker-compose.infra.yml
  docker-compose.deploy.yml
  docker-compose.app.yml
  nginx/
    nginx.conf.template
```

- `okcms init` copies files from `infrastructure/**` directly
- `assets.ts` and `theme-assets.ts` **deleted**
- `scripts/sync-infrastructure.ts` **deleted** (no mirror gate needed)
- `docker/` (monorepo root) remains for **local development** (copies all workspaces, installs with `--filter '@oktis-works/*'`)
- `infrastructure/docker/` is for **user projects** (production, `--production` only)

### File Ownership
| Path | Purpose | Owner |
|---|---|---|
| `docker/Dockerfile` | Local dev build | monorepo root |
| `docker/entrypoint.sh` | Local dev entrypoint | monorepo root |
| `infrastructure/docker/Dockerfile` | User project production build | `infrastructure/**` |
| `infrastructure/docker/entrypoint.sh` | User project entrypoint | `infrastructure/**` |

## Consequences

### Positive
- No generated-string drift (3.4k LOC of escaped templates removed)
- No CI mirror gate
- Easier to edit: plain files, not TS template literals
- `okcms init` copies files directly (simpler scaffold)

### Negative
- Must maintain two Dockerfiles (dev vs prod) — but they were already intentionally different
- `infrastructure/**` becomes source of truth

### Migration
- Phase F0: Create `infrastructure/**` from current `assets.ts` output
- Phase F5: Delete `assets.ts`, `theme-assets.ts`, `sync-infrastructure.ts`
- Update AGENTS.md §15.1

## References
- V3.0.0-IMPLEMENTATION-PLAN.md §3.7, §10 (F0, F5), §13.7 (AGENTS §15.1)
- AGENTS.md §15.1