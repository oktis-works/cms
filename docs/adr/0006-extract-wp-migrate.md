# ADR 0006: Extract wp-migrate to tools/wp-migrate

**Status:** Accepted
**Date:** 2026-12-03
**Decision:** D-06

## Context

`packages/cli/src/wp-migrate/` contains **8.4k LOC** of WordPress import logic:
- Only consumer of `mysql2` in the product
- One-off importer, not runtime functionality
- Ships to every install via `@oktis-works/cms` (23% of CLI code)
- `okcms media:migrate` WordPress path is the only CLI command using it

## Decision

**Extract `wp-migrate` to `tools/wp-migrate/`** (separate from product build):
- Not part of `@oktis-works/cms` publishable
- Standalone tool with its own `package.json`, dependencies (`mysql2`, etc.)
- `okcms media:migrate` WordPress path removed from CLI; users run `npx @oktis-works/wp-migrate` or install the tool separately
- WordPress importer documentation stays in `docs/`

## Consequences

### Positive
- `@oktis-works/cms` no longer ships `mysql2` (23% CLI reduction)
- Cleaner separation: importer vs runtime
- Tool can evolve independently (different release cycle)

### Negative
- Users needing WordPress migration must install separate tool
- `okcms media:migrate` loses WordPress subcommand

### Migration
- Phase F0: Move `packages/cli/src/wp-migrate` → `tools/wp-migrate`, remove `mysql2` from product
- Update CLI help, remove WordPress path from `media:migrate`
- Document standalone usage

## References
- V3.0.0-IMPLEMENTATION-PLAN.md §3.7, §10 (F0), §11 (breaking change #5)
- AGENTS.md §15.2