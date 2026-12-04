# ADR 0009: Playwright + axe as Dev-Only Verification for Admin

**Status:** Accepted
**Date:** 2026-12-03
**Decision:** D-09

## Context

Removing Astro (D-03) is a **visual-regression risk**:
- 29 admin routes with complex interactions
- No browser tests exist today
- SSR→SPA transition changes rendering timing, hydration, CSP
- RTL (14 locales including ar, he) and a11y must be verified

Current verification: manual, non-repeatable.

## Decision

**Add Playwright + axe-core as dev-only verification for the 29 admin routes.**

### Scope
- **Dev-only**: runs locally and in CI on PRs, not in production build
- **29 routes**: smoke test each route loads, no console errors, basic a11y
- **8 critical flows**: login/logout, create/edit/publish content, upload media, create field group, customize theme with preview, activate plugin + render its admin page, create user + role, moderate comment
- **3 viewports**: 1440, 1024, 390 + RTL
- **axe-core**: automated a11y scan on each route

### Not in Scope
- Full visual regression (pixel diff) — screenshots reviewed manually in F3
- Performance budgets — measured separately (F0 baselines, enforced from F3)
- Cross-browser — Chromium only for dev verification

### Tooling
```json
{
  "devDependencies": {
    "@playwright/test": "^1.40",
    "axe-core": "^4.8",
    "axe-playwright": "^2.0"
  }
}
```

## Consequences

### Positive
- Automated catch for visual/behavior regressions in F3
- A11y baseline for 29 routes
- Repeatable, runs in CI on every PR

### Negative
- Adds ~2 min to CI (dev-only, parallelizable)
- Playwright browsers in CI image
- Maintenance of test selectors as UI evolves

### Migration
- Phase F0: Add Playwright + axe config, smoke tests for 29 routes
- Phase F3: Expand to 8 critical flows, 3 viewports, RTL
- Visual screenshots reviewed at F3 gate (not automated diff)

## References
- V3.0.0-IMPLEMENTATION-PLAN.md §10 (F0, F3), §12.1, §12.2
- AGENTS.md §16