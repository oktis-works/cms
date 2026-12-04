# ADR 0011: @oktis-works/validation Compatibility Shim Lifecycle

**Status:** Accepted
**Date:** 2026-12-03
**Decision:** D-11

## Context

`@oktis-works/validation` is imported by:
- 11 internal manifests (packages that will be merged)
- External plugins/themes (unknown count)

Removing the import path in the same release that collapses 19→2 packages maximizes blast radius.

## Decision

**Three-phase lifecycle for `@oktis-works/validation`:**

| Release | `@oktis-works/validation` | `@oktis-works/cms` | Action |
|---|---|---|---|
| **3.0.0** | Publish shim (version ahead of npm), **not deprecated** | 3.0.0 | Shim re-exports `cms/sdk/validation`; peer dependency `^3.0.0` |
| **3.0.1** | No new version; **deprecated** | 3.0.1 | `npm deprecate`; shim stays in repo/matrix for 3.0.x repair window |
| **3.0.2–3.0.x** | Frozen except corrective patches; stays deprecated | 3.0.x | Up to 3.1.0; docs point to `cms` |
| **3.1.0** | No new version; **removed** from repo/matrix | 3.1.0 | Shim source deleted; package remains on npm, deprecated and installable |
| **3.1.1+** | Frozen, deprecated | 3.1.x | No releases |

### Shim Contract (3.0.0)
- Subpaths mirror today: `.`, `./basic`, `./choice`, `./client-validate`, `./conditional`, `./media`, `./relational`, `./structural`, `./clone`
- Each subpath: one-line re-export from `@oktis-works/cms/sdk/validation/<name>`
- **No validation logic duplicated**; **no literal `CMS_VERSION`**
- `peerDependencies`: `@oktis-works/cms: ^3.0.0` (not hard dependency)
- ESM-only, matching today

### Why This Split?
- **Deprecating in a patch would freeze code too early** — shim may need missing subpath/peer-range fixes during 3.0.x
- **Warning should follow adoption, not precede it** — if deprecated days after 3.0.0, users see "deprecated" before migrating
- **Semver convention**: deprecate in minor/patch, remove after minor window, never in same step as announcement

### Carrier Check
- `CMS_VERSION` is **only** in `@oktis-works/cms` tarball (`dist/sdk/validation/compatibility.js`)
- Shim re-exports it; does not embed second constant
- Verify: `npm view @oktis-works/cms version` → tarball `CMS_VERSION === '3.0.0'` → shim resolves same value

## Consequences

### Positive
- External plugins/themes get migration window (3.0.x)
- No `npm unpublish` — shim stays installable indefinitely
- Clear signal: deprecation in 3.0.1, removal in 3.1.0

### Negative
- Temporary extra package in 3.0.x (3 publishables instead of 2)
- Must maintain shim through 3.0.x repair window

### Migration
- Phase F1: Build shim in `packages/validation` (re-exports only), add to publish matrix
- Phase F6: Publish 3.0.0 with shim (not deprecated)
- Phase F7: Publish 3.0.1, deprecate shim
- Phase F8: Publish 3.1.0, remove shim from repo/matrix

## References
- V3.0.0-IMPLEMENTATION-PLAN.md §3.7, §10 (F1, F6, F7, F8), §13.4, §13.6, §13.8
- AGENTS.md §2, §2.7, §13.8