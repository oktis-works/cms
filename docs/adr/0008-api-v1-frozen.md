# ADR 0008: API v1 Byte-Compatible, Legacy Aliases Deprecated Not Deleted

**Status:** Accepted
**Date:** 2026-12-03
**Decision:** D-08

## Context

Current API has **143 routes** (Appendix B) consumed by:
- Admin SPA (29 routes)
- Themes (web rendering, public routes)
- Plugins (admin extensions, webhooks, blocks)
- Mobile clients and external scripts
- CLI/deploy operations

## Decision

**API v1 is frozen for 3.0.0.**
- All 143 routes preserved: method, path, status codes, JSON shapes
- **Additions allowed** (e.g., `GET /api/v1/runtime-config`)
- **Removals forbidden** — legacy aliases (`/categories`, `/tags`, `/posts`, `/pages`) stay as deprecated aliases
- Contract tests run old and new app side-by-side (F2 gate)

### Preserved Aliases (Legacy)
| Alias | Canonical | Status |
|---|---|---|
| `GET/POST/PUT/DELETE /api/v1/categories` | `/api/v1/taxonomies` (category) | deprecated |
| `GET/POST/PUT/DELETE /api/v1/tags` | `/api/v1/taxonomies` (tag) | deprecated |
| `GET/POST/PUT/DELETE /api/v1/posts` | `/api/v1/content` (type=post) | deprecated |
| `GET/POST/PUT/DELETE /api/v1/pages` | `/api/v1/content` (type=page) | deprecated |

### New in 3.0.0
- `GET /api/v1/runtime-config` — public, cacheable, replaces `PUBLIC_API_URL` build-time trap

## Consequences

### Positive
- Zero breaking changes for themes, plugins, mobile clients, scripts
- Themes/plugins don't need updates for 3.0.0
- Safe migration path

### Negative
- Carries legacy aliases forward (technical debt)
- Cannot simplify API surface in 3.0.0

### Migration
- Phase F0: Capture route table + response fixtures for all 143 routes
- Phase F2: Side-by-side contract tests (143/143)
- Deprecation notices in OpenAPI spec / docs for aliases
- Removal considered post-3.0 (major version)

## References
- V3.0.0-IMPLEMENTATION-PLAN.md §3.7, §3.8, §6.6, §10 (F0, F2), §11 (breaking changes)
- AGENTS.md §15 (build invariants)