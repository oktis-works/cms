// @oktis-works/plugin-runtime - Contract tests for the fixes in 3.1.4
//
// Three defects shipped because the runtime accepted anything and the failure
// surfaced far away from the cause:
//   - a field type category outside the canonical set was dropped silently by
//     the field registry (the type never reached the Admin picker);
//   - a route declared as `/my-plugin/ping` (the documented form) registered
//     fine but never matched, because dispatch compares the path relative to
//     `/api/v1/plugins/<name>`;
//   - the published docs used `api.adminApi`, which the runtime never exposed.

import { describe, expect, it, vi } from 'vitest';
import { createPluginApi, type PluginApiDependencies } from './plugin-api.js';
import { validateManifestV2 } from './manifest.js';

function dependencies(overrides: Partial<PluginApiDependencies> = {}): PluginApiDependencies {
  return {
    hooks: {
      addAction: vi.fn(), addFilter: vi.fn(), removeAction: vi.fn(), removeFilter: vi.fn(),
      hasAction: vi.fn(() => false), hasFilter: vi.fn(() => false), didAction: vi.fn(() => 0),
      getCurrentHook: vi.fn(() => null),
    },
    manifest: { name: 'contract-plugin', version: '1.0.0' },
    settings: { get: vi.fn(async () => undefined), set: vi.fn(async () => undefined) },
    eventBus: { emit: vi.fn(async () => undefined) },
    db: { query: vi.fn(async () => []) },
    getTenantId: () => 'tenant-a',
    getUserId: () => 'user-a',
    getRequestId: () => 'request-a',
    getTenantById: vi.fn(async (id: string) => ({ id, name: 'Tenant', slug: 'tenant' })),
    getUserById: vi.fn(async (id: string) => ({ id, email: 'user@example.com', name: 'User', roles: [] })),
    registerRoutes: vi.fn(),
    registerContentFields: vi.fn(),
    registerFieldTypes: vi.fn(),
    allowedPermissions: ['routes:register', 'field-types:register'],
    ...overrides,
  } as PluginApiDependencies;
}

describe('plugin API contracts (3.1.4)', () => {
  it('exposes the same object as api.admin and the deprecated api.adminApi', () => {
    const { api } = createPluginApi(dependencies());
    expect(api.adminApi).toBe(api.admin);
  });

  it('rejects a field type category outside the canonical set', () => {
    const { api } = createPluginApi(dependencies());
    expect(() =>
      api.addFieldType({
        type: 'mermaid',
        label: 'Mermaid',
        category: 'content' as never,
        icon: 'git-merge',
        supportsConditions: true,
        isLayout: false,
        adminComponentPath: '@/plugins/x/admin/components/MermaidField.tsx',
      })
    ).toThrow(/Invalid field type category "content"/);
  });

  it('accepts a canonical field type category', () => {
    const { api } = createPluginApi(dependencies());
    expect(() =>
      api.addFieldType({
        type: 'mermaid',
        label: 'Mermaid',
        category: 'conteudo',
        icon: 'git-merge',
        supportsConditions: true,
        isLayout: false,
        adminComponentPath: '@/plugins/x/admin/components/MermaidField.tsx',
      })
    ).not.toThrow();
  });

  it('normalizes a plugin-prefixed route path to the relative form', () => {
    const { api } = createPluginApi(dependencies());
    api.addRoute({ method: 'GET', path: '/contract-plugin/ping', handler: async () => ({ ok: true }) });
    // Same route in the relative form must collide, proving both normalize alike.
    expect(() =>
      api.addRoute({ method: 'GET', path: '/ping', handler: async () => ({ ok: true }) })
    ).toThrow(/already registered/);
  });

  it('keeps a relative route path working', () => {
    const { api } = createPluginApi(dependencies());
    expect(() =>
      api.addRoute({ method: 'GET', path: '/ping', handler: async () => ({ ok: true }) })
    ).not.toThrow();
  });
});

describe('manifest field type validation (3.1.4)', () => {
  const base = {
    name: 'p',
    version: '1.0.0',
    main: 'index.js',
    manifestVersion: 2,
    permissions: ['field-types:register'],
  };

  it('rejects a field type with a non-canonical category', () => {
    const issues = validateManifestV2({
      ...base,
      fieldTypes: [
        {
          type: 'mermaid',
          label: 'Mermaid',
          category: 'content',
          icon: 'git-merge',
          adminComponentPath: '@/plugins/p/admin/components/MermaidField.tsx',
        },
      ],
    });
    expect(issues.join('\n')).toMatch(/category "content" invalid/);
  });

  it('accepts the canonical categories', () => {
    const issues = validateManifestV2({
      ...base,
      fieldTypes: [
        {
          type: 'mermaid',
          label: 'Mermaid',
          category: 'conteudo',
          icon: 'git-merge',
          adminComponentPath: '@/plugins/p/admin/components/MermaidField.tsx',
        },
      ],
    });
    expect(issues).toEqual([]);
  });
});
