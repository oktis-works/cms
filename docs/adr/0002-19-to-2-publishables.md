# ADR 0002: Collapse 19 Publishable Artifacts to 2

**Status:** Accepted
**Date:** 2026-12-03
**Decision:** D-02

## Context

Current publishable artifacts (19):

| Package | Current Version | v3 Fate |
|---|---|---|
| `@oktis-works/admin` | 1.1.4 | merged into `cms/src/admin` |
| `@oktis-works/api` | 1.0.14 | merged into `cms/src/server/http` + modules |
| `@oktis-works/web` | 1.0.17 | merged into `cms/src/server/modules/web` |
| `@oktis-works/worker` | 0.8.26 | merged into `cms` worker mode |
| `@oktis-works/core` | 1.0.23 | merged into `cms/src/server/modules/*` + `sdk` |
| `@oktis-works/database` | 1.0.4 | merged into `cms/src/server/db` |
| `@oktis-works/auth` | 1.0.1 | merged into `cms/src/server/modules/auth` |
| `@oktis-works/config` | 3.1.2 | merged into `cms/src/server/config` |
| `@oktis-works/types` | 1.0.3 | merged into `cms/src/sdk/types` |
| `@oktis-works/validation` | 1.0.15 | compatibility shim (3.0.0), deprecated (3.0.1), removed (3.1.0) |
| `@oktis-works/plugin-sdk` | 0.8.5 | merged into `cms/src/sdk/plugin` |
| `@oktis-works/plugin-runtime` | 0.8.6 | merged into `cms/src/server/modules/plugins/runtime` |
| `@oktis-works/theme-sdk` | 1.0.16 | merged into `cms/src/sdk/theme` |
| `@oktis-works/theme-runtime` | 1.0.16 | merged into `cms/src/server/modules/themes/runtime` |
| `@oktis-works/theme-builder` | 1.0.18 | merged into `cms/src/cli/theme-builder` |
| `@oktis-works/ui` | 0.6.6 | merged into `cms/src/admin/ui` |
| `@oktis-works/api-client` | 0.7.10 | merged into `cms/src/sdk/api-client` |
| `@oktis-works/cms` (root) | private | becomes the publishable |
| `create-okcms` | 1.x | unchanged, stays unscoped |

Each release requires 19 changesets, 19 version bumps, 19 changelog entries, 19 npm publishes.

## Decision

**Two permanent publishables from 3.0.0:**
1. `@oktis-works/cms` — the entire product (server + admin + cli + sdk)
2. `create-okcms` — unscoped wrapper, owns the `okcms` bin, stays on 1.x line

**Transition (3.0.0 only):**
- `@oktis-works/validation` published as a **compatibility shim** (re-exports `cms/sdk/validation`, peer dependency on `cms ^3.0.0`, no duplicated `CMS_VERSION`)
- Shim is **not deprecated in 3.0.0**; deprecated in **3.0.1** (F7); removed from repo/matrix in **3.1.0** (F8)
- Other 16 artifacts: no new versions after 3.0.0, deprecated after publish verification (§13.6)

## Consequences

### Positive
- One version, one changelog, one release PR
- No cross-package dependency hell
- `prepare-publish.mjs` (workspace:* rewriting) deleted
- CI publish workflow targets 2 packages (3 during 3.0.x including shim)

### Negative
- External consumers of internal packages must migrate to `@oktis-works/cms` subpath imports
- Codemod required for import path updates
- Validation shim adds temporary complexity

### Migration
- Phase F1: Create `packages/cms`, move modules, add subpath exports
- Internal re-export shims during transition
- Published validation shim for 3.0.x repair window
- Migration guide + codemod ship with 3.0.0

## References
- V3.0.0-IMPLEMENTATION-PLAN.md §3.7, §10 (F1, F6, F7, F8), §13.6, §13.8
- AGENTS.md §2, §2.7, §3, §15.2