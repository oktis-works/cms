// @oktis-works/cms - CSP Middleware
// Strict CSP without inline scripts

import { getConfig } from '../../config/index.js';

export function apiCspMiddleware(c: any, next: () => Promise<void>): Promise<void> {
  const config = getConfig();
  const isProd = config.app.nodeEnv === 'production';

  const csp = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'", // Allow inline styles for admin
    "img-src 'self' data: https:",
    "font-src 'self' https://fonts.gstatic.com",
    "connect-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');

  c.header('Content-Security-Policy', csp);
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('X-Frame-Options', 'DENY');
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin');

  if (isProd) {
    c.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  return next();
}