// @oktis-works/admin - Public web app base URL
//
// The Admin runs on its own origin (3011 in development, admin.example.com in
// production) while themes and their assets are served by the web app (3001 /
// example.com). Links that point at theme files must resolve against the web
// origin, never against the Admin.
//
// `import.meta.env` is inlined into the client bundle at build time, so a
// prebuilt Admin must read the operator value from the
// `<meta name="okcms-web-url">` tag emitted by BaseLayout.astro.

export interface WebUrlSources {
  /** Build-time value (may be empty in the published package). */
  buildUrl?: string;
  /** `<meta name="okcms-web-url">` — runtime value from the SSR process env. */
  metaUrl?: string;
  /** `<meta name="okcms-api-url">` — used to derive the web port as a last resort. */
  apiUrl?: string;
  /** `import.meta.env.DEV`. */
  isDev?: boolean;
  /** `location.origin` — the Admin origin. */
  origin?: string;
}

function clean(value?: string): string {
  return (value ?? '').trim().replace(/\/$/, '');
}

/** Pure resolution order: build → meta → API port → dev default → origin. */
export function resolveWebAppBaseUrlFrom(sources: WebUrlSources): string {
  const origin = clean(sources.origin);

  const configured = clean(sources.buildUrl) || clean(sources.metaUrl);
  if (configured) {
    // A relative value ("/site") keeps the current origin, like the API client.
    return configured.startsWith('/') ? `${origin}${configured}` : configured;
  }

  // Derive the web port from the absolute API URL (:3000 → :3001).
  const api = clean(sources.apiUrl);
  const portMatch = api.match(/:(\d+)(?=\/|$)/);
  if (portMatch) {
    const apiPort = Number(portMatch[1]);
    return api.replace(`:${apiPort}`, `:${apiPort === 3000 ? 3001 : apiPort + 1}`);
  }

  // Local development: Admin on 3011, web on 3001.
  if (sources.isDev) return 'http://localhost:3001';

  // No information available: current origin as the last resort.
  return origin;
}

/** Resolve the public web app base URL in the browser (safe to call on the server). */
export function resolveWebAppBaseUrl(): string {
  if (typeof document === 'undefined') {
    return resolveWebAppBaseUrlFrom({
      buildUrl: import.meta.env['PUBLIC_WEB_URL'],
      apiUrl: import.meta.env['PUBLIC_API_URL'],
      isDev: import.meta.env.DEV,
    });
  }

  const meta = (name: string): string =>
    document.querySelector(`meta[name="${name}"]`)?.getAttribute('content') ?? '';

  return resolveWebAppBaseUrlFrom({
    buildUrl: import.meta.env['PUBLIC_WEB_URL'],
    metaUrl: meta('okcms-web-url'),
    apiUrl: meta('okcms-api-url'),
    isDev: import.meta.env.DEV,
    origin: location.origin,
  });
}
