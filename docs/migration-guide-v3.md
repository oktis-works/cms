# OkCMS v3.0.0 Migration Guide

This guide covers migrating from OkCMS v2.x to v3.0.0.

## Breaking Changes

### 1. Package Structure (19 → 2 packages)

**Before (v2.x):**
```bash
@oktis-works/admin
@oktis-works/api
@oktis-works/api-client
@oktis-works/auth
@oktis-works/config
@oktis-works/core
@oktis-works/database
@oktis-works/plugin-runtime
@oktis-works/plugin-sdk
@oktis-works/theme-builder
@oktis-works/theme-runtime
@oktis-works/theme-sdk
@oktis-works/types
@oktis-works/ui
@oktis-works/web
@oktis-works/worker
@oktis-works/validation
```

**After (v3.0.0):**
```bash
@oktis-works/cms      # Main package (all server, SDK, CLI, admin)
create-okcms          # Project scaffolder (unscoped, owns `okcms` binary)
# @oktis-works/validation — shim removed in 3.1.0 (see below)
```

### 2. Import Updates

**Deep imports (v2.x) → Subpath exports (v3.0.0):**

| v2.x Import | v3.0.0 Import |
|-------------|---------------|
| `@oktis-works/core` | `@oktis-works/cms` |
| `@oktis-works/database` | `@oktis-works/cms` |
| `@oktis-works/auth` | `@oktis-works/cms` |
| `@oktis-works/config` | `@oktis-works/cms` |
| `@oktis-works/api-client` | `@oktis-works/cms/sdk/api-client` |
| `@oktis-works/plugin-sdk` | `@oktis-works/cms/sdk/plugin` |
| `@oktis-works/theme-sdk` | `@oktis-works/cms/sdk/theme` |
| `@oktis-works/types` | `@oktis-works/cms/sdk/types` |
| `@oktis-works/validation` | `@oktis-works/cms/sdk/validation` |

### 3. Server Unification

**Before:** Separate API, Web, Admin, Worker processes
**After:** Single Hono app serves API + Web + Admin + Jobs (pg-boss)

```typescript
// v2.x - Multiple entry points
// api/src/main.ts
// web/src/main.ts
// admin/src/main.ts
// worker/src/main.ts

// v3.0.0 - Single entry point
// packages/cms/src/server/main.ts
// Modes: --worker (jobs only), default (all)
```

### 4. Job Queue: BullMQ → pg-boss

```typescript
// v2.x - BullMQ + Redis required
import { Queue } from 'bullmq';

// v3.0.0 - pg-boss (PostgreSQL-based), Redis optional
// Same job payloads, no Redis required for single-instance
```

### 5. Redis Optional

```bash
# v2.x - Redis required
REDIS_URL=redis://localhost:6379

# v3.0.0 - Redis optional (in-memory fallback)
# For multi-instance: REDIS_ADAPTER=ioredis|redis
```

### 6. Admin SPA: Astro → SolidJS

```bash
# v2.x - Astro + React islands
# v3.0.0 - SolidJS SPA (29 routes)
```

### 7. Theme Engine: React → Solid-only

```bash
# v2.x - React + Solid (dual engine)
# v3.0.0 - Solid-only (render.engine must be "solid")
```

## Migration Steps

### 1. Update Dependencies

```bash
# Remove all @oktis-works/* packages except @oktis-works/cms
npm uninstall @oktis-works/admin @oktis-works/api @oktis-works/api-client \
  @oktis-works/auth @oktis-works/config @oktis-works/core \
  @oktis-works/database @oktis-works/plugin-runtime @oktis-works/plugin-sdk \
  @oktis-works/theme-builder @oktis-works/theme-runtime @oktis-works/theme-sdk \
  @oktis-works/types @oktis-works/ui @oktis-works/web @oktis-works/worker

# Add new packages
npm install @oktis-works/cms@3.0.0
npm install -D create-okcms@1.x  # for scaffolding
```

### 2. Update Imports (Codemod Available)

Run the provided codemod:
```bash
npx @oktis-works/codemod-v3 /path/to/project
```

Or manually update imports per the table above.

### 3. Update Configuration

**v2.x:** Multiple config files per package
**v3.0.0:** Single `@oktis-works/cms` config

```typescript
// v3.0.0 - All config in one place
import { getConfig } from '@oktis-works/cms/config';

const config = getConfig();
// config.database, config.cache, config.redis, config.server, etc.
```

### 4. Database Migrations

Run migrations:
```bash
okcms db:migrate
```

The migration runner handles:
- Fresh installs (baseline V025)
- Upgrades from V025+ (automatic)
- Legacy upgrades from V018 (requires `--adopt-legacy` flag and manual review of V024)

### 5. Theme Migration

See [Theme Port Guide](./theme-port-guide.md) for React → Solid migration.

### 6. Plugin Migration

See [Plugin Import Codemod](./plugin-import-codemod.md) for deep import updates.

## Deprecation Notices

### 16 Artifacts Deprecated in 3.0.0

The following packages are **deprecated** and will not receive new versions:

```
@oktis-works/admin
@oktis-works/api
@oktis-works/api-client
@oktis-works/auth
@oktis-works/config
@oktis-works/core
@oktis-works/database
@oktis-works/plugin-runtime
@oktis-works/plugin-sdk
@oktis-works/theme-builder
@oktis-works/theme-runtime
@oktis-works/theme-sdk
@oktis-works/types
@oktis-works/ui
@oktis-works/web
@oktis-works/worker
```

They remain installable but will not be updated. Migrate to `@oktis-works/cms`.

### @oktis-works/validation Shim

- **3.0.0:** Published as compatibility shim (re-exports `@oktis-works/cms/sdk/validation`)
- **3.0.2:** First shim tarball that ships `dist/` (3.0.1 was published without it)
- **3.1.0:** Removed from the repository and the publish matrix

```ts
// Required from 3.1.0 onwards
import { validate } from '@oktis-works/cms/sdk/validation';
```

The last published shim (`3.0.2`) stays installable on npm and is deprecated;
nothing is unpublished.

## Verification Checklist

- [ ] All `@oktis-works/*` imports updated to `@oktis-works/cms` subpaths
- [ ] `package.json` dependencies updated
- [ ] `okcms db:migrate` runs successfully
- [ ] Admin accessible at `/admin`
- [ ] API routes respond at `/api/v1/*`
- [ ] Themes work (Solid-only)
- [ ] Plugins load correctly
- [ ] Jobs process via pg-boss
- [ ] Redis optional (or configured for multi-instance)

## Rollback

If issues arise:
1. Keep v2.x branch: `git checkout v2.x`
2. Previous `latest` dist-tag preserved on npm
3. `create-okcms` 1.x still scaffolds v2.x compatible projects

## Support

- Migration issues: GitHub Issues
- Commercial support: OkCMS Enterprise