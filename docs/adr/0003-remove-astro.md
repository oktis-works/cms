# ADR 0003: Remove Astro, Admin Becomes Solid SPA

**Status:** Accepted
**Date:** 2026-12-03
**Decision:** D-03

## Context

Current admin (`apps/admin`) is an Astro 7.3.5 project:
- 29 thin `.astro` pages that mount Solid islands (`client:load`)
- `middleware.ts` (268 LOC): resolves session in SSR, injects i18n, proxies `/api`, hashes inline island scripts for CSP
- Build output: static HTML + JS islands served by Astro's Node server (`@astrojs/node`)

Astro exists **only to host 29 admin pages and 33 islands**. It adds:
- A second server runtime (`@astrojs/node`)
- Middleware complexity for CSP inline-script hashing
- Build complexity (Astro + Vite + Solid)
- SSR-only behaviors that must be ported to SPA

## Decision

**Remove Astro entirely.** Admin becomes a **Solid SPA served by the CMS server**:
- Vite + Solid + `@solidjs/router` (same as current islands)
- 29 routes with **identical URLs** preserved
- Single Hono app serves `/admin/**` (or admin host `/`) with SPA fallback
- No SSR — all data fetched client-side via API
- CSP becomes strict (`script-src 'self'`; no hash rewriting middleware)
- Runtime config via `GET /api/v1/runtime-config` (public, cacheable) instead of build-time `PUBLIC_API_URL`

### Preserved from Current Admin
- All 29 routes (Appendix A)
- All 114 API client methods (Appendix C, minus 12 orphans)
- All 14 locales, RTL support
- Plugin admin bundles (`GET /plugins/:name/admin-bundle`)
- Theme customizer preview iframe flow
- Session guard (3 states, proactive refresh, CSRF retry, cross-tab lock)

### Removed
- `apps/admin/src/middleware.ts` (268 LOC) — CSP hashing, SSR session resolution
- `apps/admin/src/lib/csp-inline-scripts.ts` and its test
- Astro build, `@astrojs/node`, `@astrojs/solid-js`
- Inline island bootstrap scripts
- `PUBLIC_API_URL` build-time trap

## Consequences

### Positive
- One server framework (Hono)
- One build (Vite for admin, tsc for server)
- Strict CSP without middleware hacks
- Admin is a true SPA — no SSR hydration mismatches
- Simpler mental model: server = API + static, admin = client

### Negative
- Visual regression risk (F3 gate: Playwright + axe screenshots)
- Initial load fetches more data (mitigated by code splitting)
- `PUBLIC_API_URL` deployments must migrate to runtime config

### Migration
- Phase F0: Freeze API v1, add parity harness, remove dead code
- Phase F3 (4 weeks): Build SPA, port features area by area, visual regression gate
- `D-09`: Playwright + axe as dev-only verification for 29 routes

## References
- V3.0.0-IMPLEMENTATION-PLAN.md §3.2, §3.3, §4.7, §6.1, §10 (F0, F3), §12.1
- AGENTS.md §2.9, §15, §16