# OkCMS v3.0.0 Operator Notes

Release date: 2026-12-04
Version: 3.0.0

## Overview

OkCMS v3.0.0 is a major architectural release consolidating 19 packages into 2, unifying the server, and modernizing the stack.

## Key Changes for Operators

### 1. Single Binary Deployment

**Before:** Multiple services (API, Web, Admin, Worker)
**After:** Single `okcms` binary with modes:

```bash
# All-in-one (default)
okcms start

# Worker only (for horizontal scaling)
okcms start --worker

# API + Admin only (no worker)
okcms start --no-worker
```

### 2. Docker Images

**New image structure:**
```dockerfile
# infrastructure/docker/Dockerfile (production)
# - Multi-stage build
# - Non-root user
# - Only production dependencies
# - Health checks included
```

**Compose files:**
```yaml
# docker-compose.infra.yml    # PostgreSQL, Redis (optional)
# docker-compose.app.yml      # Application service
# docker-compose.deploy.yml   # Blue/green deployment
```

### 3. Database

- **PostgreSQL 16+** required (no MySQL support)
- **RLS (Row Level Security)** enabled by default
- **Migrations** run automatically on `okcms start` or `okcms db:migrate`
- **Baseline:** V025 (fresh installs), upgrades from V025+ automatic
- **Legacy V018:** Requires `--adopt-legacy` flag and manual review

### 4. Redis Optional

```bash
# Single instance (default) - in-memory cache/rate-limit
# No Redis required

# Multi-instance - set REDIS_ADAPTER
REDIS_ADAPTER=ioredis  # or 'redis' for node-redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=optional
REDIS_DB=0
```

### 5. Job Queue: pg-boss

- **No BullMQ/Redis** required for jobs
- **PostgreSQL-based** job queue
- **Same job payloads** as v2.x
- **Worker mode:** `okcms start --worker`

### 6. Environment Variables

**Required:**
```bash
DATABASE_URL=postgresql://user:pass@host:5432/db
JWT_KEYS=<RS256 JWK Set>  # Generate with `okcms dev` or `okcms doctor`
```

**Optional:**
```bash
REDIS_ADAPTER=ioredis|redis     # For multi-instance cache/rate-limit
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0
LOG_LEVEL=info
NODE_ENV=production
```

### 7. JWT_KEYS Validation

**New in 3.0.0:** `JWT_KEYS` validation at:
- **Boot:** API exits FATAL in production if invalid
- **Deploy:** `okcms deploy` refuses if missing/invalid
- **Doctor:** `okcms doctor` includes `jwt-keys` check

Generate keys:
```bash
okcms dev  # Generates .env with JWT_KEYS
# or
okcms doctor --generate-jwt-keys
```

### 8. Admin SPA

- **SolidJS SPA** (no Astro)
- **29 routes** at `/admin/*`
- **Served statically** by API in production
- **Runtime config** via `<meta name="okcms-api-url">`

### 9. Theme Engine

- **Solid-only** (`render.engine: "solid"` required)
- **6 default layouts**
- **Islands hydration** for interactive components
- **Theme builder** outputs SSR artifact

### 10. Plugin System

- **Runtime admin bundles** via `okcms plugin:build`
- **Served at** `GET /api/v1/plugins/:name/admin-bundle`
- **No project-level Vite config** needed

## Deployment Checklist

### Pre-Deploy
- [ ] PostgreSQL 16+ running
- [ ] `JWT_KEYS` generated and valid
- [ ] `DATABASE_URL` configured
- [ ] Redis configured (if multi-instance)
- [ ] Domain/DNS configured

### Deploy
```bash
# First deploy
okcms deploy

# Updates
okcms update
okcms deploy

# Blue/green
okcms deploy --target blue
okcms deploy --target green
```

### Post-Deploy
- [ ] `okcms doctor` passes
- [ ] Admin accessible at `/admin`
- [ ] API health at `/api/v1/health`
- [ ] Jobs processing (check logs)
- [ ] Rate limiting working

## Rollback

```bash
# List deployments
okcms rollback

# Rollback to previous
okcms rollback --to <deployment-id>

# Or blue/green switch
okcms deploy --target <previous-color>
```

## Monitoring

### Health Endpoints
- `GET /api/v1/health` - API health
- `GET /api/v1/health/db` - Database connectivity
- `GET /api/v1/health/redis` - Redis (if configured)

### Logs
```bash
# Application logs
okcms logs

# Worker logs
okcms logs --worker

# Follow
okcms logs -f
```

### Metrics
- pg-boss job metrics in `pgboss` schema
- Rate limit counters in cache
- Database connection pool stats

## Known Issues

### 1. V018 Legacy Upgrade Blocker
Migration V024 (`field_group_ownership_and_page_definitions`) has `conflict_policy=block` which prevents automatic upgrade from V018 if field_definitions has data.

**Workaround:** Use `--force` flag or manual data cleanup before upgrade.

### 2. Redis Adapter
In-memory cache is per-instance. Multi-instance deployments **must** configure Redis adapter for coherent cache/rate-limit.

### 3. Theme Engine
React themes fail with `THEME_ENGINE_UNSUPPORTED`. All themes must be Solid.

## Support

- Documentation: `/docs` in admin
- CLI help: `okcms --help`
- Issues: GitHub Issues
- Enterprise: OkCMS Support Portal