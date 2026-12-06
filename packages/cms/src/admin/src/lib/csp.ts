// @oktis-works/admin - Content-Security-Policy builder
//
// The policy must follow the origins the Admin is actually configured with:
//   - same-origin proxy (PUBLIC_API_URL=/api)      → only 'self'
//   - direct absolute API (okcms start / pm2)      → API origin allowed
//   - theme previews (PUBLIC_WEB_URL)              → web origin allowed
//
// A hardcoded constant silently broke both the theme preview image (img-src)
// and every API call when the API lives on another origin (connect-src).

export interface CspOrigins {
  /** PUBLIC_API_URL — absolute URL or a relative path like "/api". */
  api?: string;
  /** PUBLIC_WEB_URL — origin that serves themes and their assets. */
  web?: string;
  /** Origin of the current request (the Admin itself). */
  self?: string;
}

/** Returns the origin of an absolute URL; relative paths and invalid values yield "". */
export function originOf(value?: string): string {
  const trimmed = value?.trim();
  if (!trimmed || trimmed.startsWith('/')) return '';
  try {
    return new URL(trimmed).origin;
  } catch {
    return '';
  }
}

function directive(name: string, self: string, extra: string[], suffix: string[] = []): string {
  const list = [self];
  for (const value of [...extra, ...suffix]) {
    if (value && !list.includes(value)) list.push(value);
  }
  return `${name} ${list.join(' ')}`;
}

/**
 * Builds the Admin CSP for the given origins.
 *
 * `script-src` deliberately has no 'unsafe-inline': the inline Astro bootstrap
 * scripts are allowed per response through SHA-256 hashes
 * (cspWithInlineScriptHashes).
 */
export function buildAdminCsp(origins: CspOrigins = {}): string {
  const self = "'self'";
  const currentOrigin = (origins.self ?? '').trim().replace(/\/$/, '');
  const api = originOf(origins.api);
  const web = originOf(origins.web);

  // The Admin's own origin is already covered by 'self'.
  const external = (value: string): string => (value && value !== currentOrigin ? value : '');
  const apiExternal = external(api);
  const webExternal = external(web);
  const externalAll = [apiExternal, webExternal].filter(Boolean);

  return [
    directive('default-src', self, []),
    `${directive('script-src', self, [])} 'wasm-unsafe-eval'`,
    `${directive('style-src', self, ['https://fonts.googleapis.com'])} 'unsafe-inline'`,
    `${directive('img-src', self, externalAll)} data: blob:`,
    `${directive('font-src', self, [webExternal])} data:`,
    directive('media-src', self, externalAll),
    directive('connect-src', self, externalAll),
    directive('frame-src', self, [webExternal]),
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
}
