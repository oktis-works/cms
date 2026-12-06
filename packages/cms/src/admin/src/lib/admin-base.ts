// @oktis-works/admin - Mount-prefix aware URLs
//
// The Admin SPA is served by the single process at `/admin/`. Solid Router
// prefixes its own `<A>`/`navigate()` targets with the router base, but raw
// browser navigations (`window.location.replace('/login')`) and plain
// `<a href="/...">` links do not know about it. Those escaped to the public
// site and answered 404 (the login redirect was the visible one).
//
// `adminHref()` keeps every absolute Admin URL inside the mount prefix while
// remaining a no-op when the SPA is served from the root (an admin host or a
// legacy deployment).

/** Mount prefix derived from the current URL (`/admin` or an empty string). */
export function adminBase(pathname = typeof window !== 'undefined' ? window.location.pathname : ''): string {
  return pathname === '/admin' || pathname.startsWith('/admin/') ? '/admin' : '';
}

/** Prefixes an absolute Admin path with the mount prefix. External URLs pass through. */
export function adminHref(path: string, base = adminBase()): string {
  if (/^(?:[a-z][a-z\d+.-]*:)?\/\//i.test(path) || path.startsWith('#')) return path;
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (!base) return normalized;
  if (normalized === base || normalized.startsWith(`${base}/`)) return normalized;
  return `${base}${normalized}`;
}
