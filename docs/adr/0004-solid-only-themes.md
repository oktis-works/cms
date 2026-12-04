# ADR 0004: Theme Engine Becomes Solid-Only in 3.0.0

**Status:** Accepted
**Date:** 2026-12-03
**Decision:** D-04

## Context

Current theme engine (`theme-builder`, `theme-runtime`, `theme-sdk`) supports **two engines**:
- React (used by default theme: ~261 LOC of React components)
- Solid (used by some plugin themes)

This requires:
- Two build branches in `theme-builder` (Vite + `@vitejs/plugin-react` + Solid)
- Dual runtime resolution in `theme-runtime`
- Permanent compatibility matrix
- React + React DOM + `@vitejs/plugin-react` in dependency graph

The default theme is the **only** React theme in the codebase.

## Decision

**3.0.0 ships Solid-only themes.**
- `render.engine` in manifest **must be `solid`**
- React themes fail at load with `THEME_ENGINE_UNSUPPORTED` and a migration link
- `@vitejs/plugin-react`, `react`, `react-dom` removed from every manifest
- Default theme ported from React to Solid with identical layouts and class names
- Porting guide added to `docs/theme-development.md` (JSX/React-to-Solid mapping, hydration differences)

**Alternative `D-04-B` (if approved):** Keep React engine for one more minor, remove in 3.2. Preserves ecosystem compatibility but fails "reduce technologies" constraint for one cycle.

## Consequences

### Positive
- One UI framework (Solid) across admin + themes + plugins
- One build pipeline for themes
- No dual-engine branch in theme-builder/runtime
- ~261 LOC port effort (measured)

### Negative
- Third-party React themes break in 3.0.0
- Requires porting guide and migration window

### Migration
- Phase F4 (3 weeks): Port default theme, make theme-builder Solid-only, enforce `render.engine: solid`, update `theme:create` templates
- Visual gate: 6-layout golden HTML matches, preview/customizer pass
- Rollback: keep React build path behind flag until Solid theme passes

## References
- V3.0.0-IMPLEMENTATION-PLAN.md §3.7, §8.2, §10 (F4), §13.6
- AGENTS.md §11, §15