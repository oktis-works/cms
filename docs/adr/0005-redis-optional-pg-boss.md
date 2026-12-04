# ADR 0005: Redis Optional, Jobs Move to pg-boss

**Status:** Accepted
**Date:** 2026-12-03
**Decision:** D-05

## Context

Current stack uses:
- **BullMQ** for job queues (webhooks, builds, cache invalidation)
- **ioredis** (3 clients: BullMQ, cache, rate-limit)
- Redis is a **mandatory infrastructure service** for all installs

For small/single-instance deployments, Redis is unnecessary overhead.

## Decision

**Redis becomes optional.**
- Jobs move from BullMQ to **pg-boss** (PostgreSQL-based queue)
  - Same payloads, same handlers
  - Runs in-process by default (`okcms start`)
  - Split mode: `okcms start --no-worker` + `okcms worker` for horizontal scale
- Cache falls back to **in-process TTL cache** (Map-based)
- Rate limiting falls back to **per-instance counters**
- Multi-instance deployments **must enable Redis** for coherent rate limits and cache invalidation (documented limitation)

**Removed:** `bullmq`, `ioredis`, third Redis client.

## Consequences

### Positive
- Zero mandatory infrastructure for small installs (single container)
- One less moving part in production
- pg-boss uses existing PostgreSQL connection pool

### Negative
- Multi-instance deployments lose coherent cache invalidation and rate limiting without Redis
- pg-boss has different performance characteristics (DB-based vs memory-based)
- Must document Redis requirement for scaled deployments

### Migration
- Phase F2: Move jobs to pg-boss, keep payloads
- Phase F5: Remove BullMQ/ioredis, add in-process fallbacks, document multi-instance Redis requirement
- Doctor warns when Redis not configured but multiple instances detected

## References
- V3.0.0-IMPLEMENTATION-PLAN.md §3.3, §10 (F2, F5), §13.6
- AGENTS.md §10, §13