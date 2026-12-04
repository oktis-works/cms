// @oktis-works/admin - CSP inline script hashes
//
// Astro emits the hydration bootstrap of every `client:*` island as an inline
// <script>. The Admin CSP is strict (no 'unsafe-inline'), so without hashes the
// browser blocks those scripts and the islands never hydrate: data screens stay
// on their loading state forever and the language dropdown does not open.
// Hashing the exact inline contents of the current response keeps the policy
// strict while allowing Astro's own bootstrap scripts.

import { createHash } from 'node:crypto';

/** Script types the browser executes; other types (e.g. JSON) are data blocks. */
const EXECUTABLE_SCRIPT_TYPES = new Set([
  '',
  'module',
  'text/javascript',
  'application/javascript',
  'text/ecmascript',
  'application/ecmascript',
]);

const SCRIPT_RE = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;

/** SHA-256 hashes (base64, CSP format) of every inline executable script. */
export function inlineScriptHashes(html: string): string[] {
  const hashes = new Set<string>();

  for (const match of html.matchAll(SCRIPT_RE)) {
    const attributes = match[1] ?? '';
    const content = match[2] ?? '';
    if (!content.trim()) continue;
    if (/\bsrc\s*=/i.test(attributes)) continue;

    const type = (/\btype\s*=\s*["']([^"']*)["']/i.exec(attributes)?.[1] ?? '')
      .trim()
      .toLowerCase();
    if (!EXECUTABLE_SCRIPT_TYPES.has(type)) continue;

    // The HTML parser normalizes newlines before the script text reaches the
    // CSP check, so hash the normalized content as well.
    const normalized = content.replace(/\r\n?/g, '\n');
    hashes.add(`sha256-${createHash('sha256').update(normalized, 'utf8').digest('base64')}`);
  }

  return [...hashes];
}

/** Appends the inline script hashes of `html` to the `script-src` directive. */
export function cspWithInlineScriptHashes(csp: string, html: string): string {
  const hashes = inlineScriptHashes(html);
  if (hashes.length === 0) return csp;

  const additions = hashes.map((hash) => `'${hash}'`).join(' ');
  return csp.replace(/(script-src)([^;]*)/i, (_match, directive: string, sources: string) =>
    `${directive}${sources} ${additions}`
  );
}
