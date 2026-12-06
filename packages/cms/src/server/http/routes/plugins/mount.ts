// @oktis-works/cms - Plugin Routes Mount
// Mounts plugin routes with dynamic dispatching

import { Hono } from 'hono';
import { getRegisteredPluginRoutes } from '../../../modules/index.js';
import { matchPluginRoutePath } from './matcher.js';
import { authMiddleware, requirePermission } from '../../middleware/auth.js';
import { pluginRateLimitMiddleware } from '../../middleware/rate-limit.js';

export function mountPluginRoutes(app: any): void {
  // Resolve the registry on every request. Tenant activation/deactivation and
  // route replacement therefore take effect without rebuilding the Hono app.
  const dispatchRequest = async (c: any, next: () => Promise<void>): Promise<any> => {
    const pluginName = c.req.param('pluginName') ?? '';
    const prefix = `/api/v1/plugins/${pluginName}`;
    const relativePath = c.req.path.slice(prefix.length) || '/';
    const candidates = getRegisteredPluginRoutes()
      .filter((entry) => entry.pluginName === pluginName)
      .flatMap((entry) => entry.routes.map((route) => ({ entry, route })))
      .filter(({ route }) => route.method === c.req.method && matchPluginRoutePath(route.path, relativePath));

    // Not a plugin route: hand the request back to the rest of the app (the
    // plugins router owns `/api/v1/plugins/*` for admin operations).
    if (candidates.length === 0) return next();

    const dispatch = async (): Promise<any> => {
      const requestTenant = c.get('tenantId') as string | undefined;
      const selected = candidates.find(({ entry }) => entry.tenantId === requestTenant)
        ?? candidates.find(({ entry }) => entry.tenantId === null);
      if (!selected) return c.notFound();

      const limiter = pluginRateLimitMiddleware(pluginName, selected.entry.rpm, selected.entry.tenantId);
      const limited = await limiter(c, async () => {});
      if (limited) return limited;

      for (const permission of selected.route.requiredPermissions ?? []) {
        const separator = permission.indexOf(':');
        if (separator <= 0 || separator === permission.length - 1) {
          return c.json({ error: 'Invalid plugin route permission' }, 500);
        }
        let authorized = false;
        await requirePermission(permission.slice(0, separator), permission.slice(separator + 1))(c, async () => {
          authorized = true;
        });
        if (!authorized) return c.res;
      }

      let index = 0;
      const runMiddleware = async (): Promise<any> => {
        const middleware = selected.route.middleware?.[index++];
        if (middleware) {
          await middleware(c, async () => { await runMiddleware(); });
          return c.res;
        }
        const response = await selected.route.handler(c, selected.entry.api);
        return response instanceof Response ? response : c.json(response as Record<string, unknown>);
      };

      try {
        return await runMiddleware();
      } catch (error) {
        console.error(`[Plugin Route] Error in ${pluginName} ${selected.route.method} ${selected.route.path}:`, error);
        return c.json({ error: 'Internal server error' }, 500);
      }
    };

    const requiresAuth = candidates.some(({ entry, route }) =>
      entry.tenantId !== null || !route.public || (route.requiredPermissions?.length ?? 0) > 0
    );
    if (requiresAuth) {
      const authResult = await authMiddleware(c, async () => {
        c.res = await dispatch();
      });
      return authResult ?? c.res;
    }
    return dispatch();
  };

  const handler = (c: any, next: () => Promise<void>) => dispatchRequest(c, next);
  app.all('/api/v1/plugins/:pluginName', handler);
  app.all('/api/v1/plugins/:pluginName/*', handler);
}