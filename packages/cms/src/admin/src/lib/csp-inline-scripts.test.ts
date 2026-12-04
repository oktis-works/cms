import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { cspWithInlineScriptHashes, inlineScriptHashes } from './csp-inline-scripts';

const sha256 = (value: string): string =>
  `sha256-${createHash('sha256').update(value, 'utf8').digest('base64')}`;

describe('inlineScriptHashes', () => {
  it('hashes inline executable scripts and ignores external and data scripts', () => {
    const html = [
      '<script>boot()</script>',
      '<script src="/_astro/page.js"></script>',
      '<script type="application/json">{"a":1}</script>',
      '<script type="module">hydrate()</script>',
      '<script type="module" src="/_astro/island.js"></script>',
      '<script></script>',
    ].join('');

    expect(inlineScriptHashes(html)).toEqual([sha256('boot()'), sha256('hydrate()')]);
  });

  it('deduplicates identical inline scripts', () => {
    expect(inlineScriptHashes('<script>same()</script><script>same()</script>')).toEqual([
      sha256('same()'),
    ]);
  });
});

describe('cspWithInlineScriptHashes', () => {
  it('appends the hashes to script-src without dropping existing sources', () => {
    const csp = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'";
    const result = cspWithInlineScriptHashes(csp, '<script>boot()</script>');

    expect(result).toContain(`script-src 'self' 'wasm-unsafe-eval' '${sha256('boot()')}'`);
    expect(result).toContain("style-src 'self'");
  });

  it('returns the policy unchanged when there is no inline script', () => {
    const csp = "script-src 'self'";
    expect(cspWithInlineScriptHashes(csp, '<script src="/a.js"></script>')).toBe(csp);
  });
});
