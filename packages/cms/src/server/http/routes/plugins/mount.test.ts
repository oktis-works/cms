// @oktis-works/api - Plugin route dispatch contract (3.1.4)
//
// The dispatcher used to 404 on every path it did not own and sat inside the API
// sub-app, behind `api.use('/api/v1/*', authMiddleware)`, so a route declared
// `public: true` could never be reached without a token. These tests pin the two
// behaviours the fix depends on: falling through for unknown paths, and
// dispatching a public route without authentication.

import { Hono } from 'hono';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const getRegisteredPluginRoutes = vi.fn();
const authMiddleware = vi.fn(async (_c: unknown, next: () => Promise<void>) => {
  await next();
});

vi.mock('../../../modules/index.js', () => ({ getRegisteredPluginRoutes }));
vi.mock('../../middleware/auth.js', () => ({
  authMiddleware,
  requirePermission: () => async (_c: unknown, next: () => Promise<void>) => {
    await next();
  },
}));
vi.mock('../../middleware/rate-limit.js', () => ({
  pluginRateLimitMiddleware: () => async (_c: unknown, next: () => Promise<void>) => {
    await next();
  },
}));

const { mountPluginRoutes } = await import('./mount.js');

function app() {
  const instance = new Hono();
  mountPluginRoutes(instance);
  // Registered after the dispatcher: represents the API sub-app.
  instance.all('/api/v1/plugins/*', (c) => c.text('api-fallback'));
  return instance;
}

describe('mountPluginRoutes', () => {
  beforeEach(() => {
    getRegisteredPluginRoutes.mockReset();
    authMiddleware.mockClear();
  });

  it('falls through when the plugin registered no route for the path', async () => {
    getRegisteredPluginRoutes.mockReturnValue([]);
    const response = await app().request('/api/v1/plugins/demo/extensions');
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('api-fallback');
  });

  it('dispatches a public route without requiring authentication', async () => {
    getRegisteredPluginRoutes.mockReturnValue([
      {
        pluginName: 'demo',
        tenantId: null,
        rpm: undefined,
        api: {},
        routes: [
          {
            method: 'GET',
            path: '/ping',
            public: true,
            handler: async () => ({ ok: true }),
          },
        ],
      },
    ]);

    const response = await app().request('/api/v1/plugins/demo/ping');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(authMiddleware).not.toHaveBeenCalled();
  });

  it('still authenticates a private route', async () => {
    getRegisteredPluginRoutes.mockReturnValue([
      {
        pluginName: 'demo',
        tenantId: null,
        rpm: undefined,
        api: {},
        routes: [{ method: 'GET', path: '/secret', handler: async () => ({ ok: true }) }],
      },
    ]);

    const response = await app().request('/api/v1/plugins/demo/secret');
    expect(authMiddleware).toHaveBeenCalled();
    expect(response.status).toBe(200);
  });
});
