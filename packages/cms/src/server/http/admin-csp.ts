// @oktis-works/cms - CSP middleware for the Admin SPA.
//
// Strict CSP that still allows the Admin's own assets plus Google Fonts.
// This is used for /admin/* routes only; the API keeps its own restricted
// policy via apiCspMiddleware.

import { getConfig } from '../config/index.js';

export function adminCspMiddleware(c: any, next: () => Promise<void>): Promise<void> {
  const config = getConfig();
  const corsOrigins = config.app.corsOrigins ?? [];

  const apiOrigin = corsOrigins
    .find((o: string) => o.includes('api'))
    ?.replace(/^https?:\/\//, '');
  const webOrigin = corsOrigins.find((o: string) => !o.includes('admin')) ?? '';

  const csp = [
    "default-src 'self'",
    "script-src 'self' 'wasm-unsafe-eval'",
    "style-src 'self' https://fonts.googleapis.com 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data: https://fonts.gstatic.com",
    "connect-src 'self'",
    "media-src 'self'",
    "frame-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');

  c.header('Content-Security-Policy', csp);
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('X-Frame-Options', 'DENY');
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin');

  return next();
}
