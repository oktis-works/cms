// @oktis-works/admin - Public web app base URL
//
// The Admin runs on its own origin (3011 in development) while themes and
// their assets are served by the web app (3001). Links that point at theme
// files must resolve against the web origin, never against the Admin.

/** Resolve the public web app base URL used for theme previews and assets. */
export function resolveWebAppBaseUrl(): string {
  const envUrl = import.meta.env.PUBLIC_WEB_URL?.trim();
  if (envUrl) return envUrl.replace(/\/$/, '');

  // Fallback: derive from PUBLIC_API_URL by shifting the port (:3000 → :3001).
  const apiUrl = import.meta.env.PUBLIC_API_URL?.trim();
  if (apiUrl) {
    const portMatch = apiUrl.match(/:(\d+)(?=\/|$)/);
    if (portMatch) {
      const apiPort = Number(portMatch[1]);
      const webPort = apiPort === 3000 ? 3001 : apiPort + 1;
      return apiUrl.replace(`:${apiPort}`, `:${webPort}`);
    }
  }

  // Local development: Admin on 3011, web on 3001.
  if (import.meta.env.DEV) return 'http://localhost:3001';

  // No information available: current origin as the last resort.
  if (typeof location !== 'undefined') return location.origin;
  return '';
}
