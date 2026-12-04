# Plugin Import Codemod (v2.x → v3.0.0)

This guide covers updating plugin imports from v2.x deep imports to v3.0.0 subpath exports.

## Automated Codemod

Run the codemod shipped with this repository (from an OkCMS checkout). It is a dry run
by default and rewrites imports and manifest dependency keys:

```bash
node scripts/codemod-plugin-imports.mjs /path/to/plugin
node scripts/codemod-plugin-imports.mjs /path/to/plugin --write
```

There is no published `@oktis-works/codemod-v3` package; do not rely on `npx` for this step.

## Manual Import Mapping

### Core SDK Imports

| v2.x (Deprecated) | v3.0.0 (Current) |
|-------------------|------------------|
| `@oktis-works/types` | `@oktis-works/cms/sdk/types` |
| `@oktis-works/validation` | `@oktis-works/cms/sdk/validation` |
| `@oktis-works/validation/basic` | `@oktis-works/cms/sdk/validation/basic` |
| `@oktis-works/validation/choice` | `@oktis-works/cms/sdk/validation/choice` |
| `@oktis-works/validation/conditional` | `@oktis-works/cms/sdk/validation/conditional` |
| `@oktis-works/validation/media` | `@oktis-works/cms/sdk/validation/media` |
| `@oktis-works/config` | `@oktis-works/cms/config` |
| `@oktis-works/database` | `@oktis-works/cms` (db functions) |
| `@oktis-works/auth` | `@oktis-works/cms` (auth functions) |

### Plugin SDK Imports

| v2.x (Deprecated) | v3.0.0 (Current) |
|-------------------|------------------|
| `@oktis-works/plugin-sdk` | `@oktis-works/cms/sdk/plugin` |
| `@oktis-works/plugin-runtime` | `@oktis-works/cms` (runtime) |

### Theme SDK Imports

| v2.x (Deprecated) | v3.0.0 (Current) |
|-------------------|------------------|
| `@oktis-works/theme-sdk` | `@oktis-works/cms/sdk/theme` |
| `@oktis-works/theme-runtime` | `@oktis-works/cms` (runtime) |
| `@oktis-works/theme-builder` | `@oktis-works/cms` (builder) |

### Admin/UI Imports

| v2.x (Deprecated) | v3.0.0 (Current) |
|-------------------|------------------|
| `@oktis-works/admin` | `@oktis-works/cms` (admin components) |
| `@oktis-works/ui` | `@oktis-works/cms` (UI components) |
| `@oktis-works/api-client` | `@oktis-works/cms/sdk/api-client` |

## Before/After Examples

### Plugin Registration (v2.x)
```typescript
// v2.x
import { definePlugin } from '@oktis-works/plugin-sdk';
import { z } from '@oktis-works/validation';

export default definePlugin({
  name: 'my-plugin',
  register(api) {
    api.addFieldType({
      type: 'my-field',
      // ...
    });
  }
});
```

### Plugin Registration (v3.0.0)
```typescript
// v3.0.0
import { definePlugin } from '@oktis-works/cms/sdk/plugin';
import { z } from '@oktis-works/cms/sdk/validation';

export default definePlugin({
  name: 'my-plugin',
  register(api) {
    api.addFieldType({
      type: 'my-field',
      // ...
    });
  }
});
```

### Field Type Definition (v2.x)
```typescript
// v2.x
import { FieldTypeDefinition } from '@oktis-works/types';
import { string, object } from '@oktis-works/validation';

const MyFieldConfig = object({
  apiKey: string().min(1),
});

export const myFieldType: FieldTypeDefinition = {
  type: 'my-field',
  label: 'My Field',
  category: 'custom',
  configSchema: MyFieldConfig,
  // ...
};
```

### Field Type Definition (v3.0.0)
```typescript
// v3.0.0
import { FieldTypeDefinition } from '@oktis-works/cms/sdk/types';
import { string, object } from '@oktis-works/cms/sdk/validation';

const MyFieldConfig = object({
  apiKey: string().min(1),
});

export const myFieldType: FieldTypeDefinition = {
  type: 'my-field',
  label: 'My Field',
  category: 'custom',
  configSchema: MyFieldConfig,
  // ...
};
```

### Theme Definition (v2.x)
```typescript
// v2.x
import { ThemeManifest } from '@oktis-works/theme-sdk';

export const manifest: ThemeManifest = {
  name: 'my-theme',
  render: { engine: 'solid' },
  // ...
};
```

### Theme Definition (v3.0.0)
```typescript
// v3.0.0
import { ThemeManifest } from '@oktis-works/cms/sdk/theme';

export const manifest: ThemeManifest = {
  name: 'my-theme',
  render: { engine: 'solid' },
  // ...
};
```

## Package.json Updates

### v2.x
```json
{
  "dependencies": {
    "@oktis-works/plugin-sdk": "^2.0.0",
    "@oktis-works/validation": "^2.0.0",
    "@oktis-works/types": "^2.0.0"
  },
  "peerDependencies": {
    "@oktis-works/core": "^2.0.0"
  }
}
```

### v3.0.0
```json
{
  "dependencies": {
    "@oktis-works/cms": "^3.0.0"
  },
  "peerDependencies": {
    "@oktis-works/cms": "^3.0.0"
  }
}
```

## Manifest Compatibility

Update `manifest.json` compatibility range:

```json
{
  "compatibility": {
    "okcms": ">=3.0.0 <4.0.0"
  }
}
```

## Validation Shim (Temporary)

The `@oktis-works/validation` shim is published in 3.0.0 for backward compatibility:

```typescript
// Still works in 3.0.0 (deprecated in 3.0.1)
import { z } from '@oktis-works/validation';

// Preferred in 3.0.0+
import { z } from '@oktis-works/cms/sdk/validation';
```

## Codemod Rules

The codemod applies these transformations:

1. **Package renames:** `@oktis-works/*` → `@oktis-works/cms` or subpaths
2. **Subpath exports:** Deep imports → explicit subpath exports
3. **Peer deps:** Update to `@oktis-works/cms`
4. **Manifest:** Update `compatibility.okcms` to `>=3.0.0 <4.0.0`

## Excluded Patterns

The codemod does NOT modify:
- `create-okcms` (unscoped, stays as-is)
- Non-`@oktis-works` packages
- Type-only imports that don't match patterns

## Verification

After running codemod:

```bash
# Check for remaining v2.x imports
grep -r "@oktis-works/" src/ --include="*.ts" --include="*.tsx" | grep -v "cms/"

# Should return empty (except validation shim if intentionally kept)
```

## Troubleshooting

| Error | Solution |
|-------|----------|
| `Module not found: @oktis-works/plugin-sdk` | Update to `@oktis-works/cms/sdk/plugin` |
| `Cannot find module '@oktis-works/types'` | Update to `@oktis-works/cms/sdk/types` |
| Type errors after migration | Run `bun run typecheck` in plugin |
| Peer dependency warning | Ensure `@oktis-works/cms` in peerDependencies |