import { describe, expect, it } from 'vitest';
import { buildAdminCsp, originOf } from './csp';

function directive(csp: string, name: string): string {
  return csp.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${name} `)) ?? '';
}

describe('originOf', () => {
  it('accepts absolute URLs and ignores relative or invalid values', () => {
    expect(originOf('https://api.example.com/v1')).toBe('https://api.example.com');
    expect(originOf('/api')).toBe('');
    expect(originOf('not a url')).toBe('');
    expect(originOf(undefined)).toBe('');
  });
});

describe('buildAdminCsp', () => {
  it('keeps the strict same-origin policy in proxy mode', () => {
    const csp = buildAdminCsp({ api: '/api', self: 'http://localhost:3011' });
    expect(directive(csp, 'connect-src')).toBe("connect-src 'self'");
    expect(directive(csp, 'frame-src')).toBe("frame-src 'self'");
    expect(directive(csp, 'img-src')).toContain("'self'");
  });

  it('allows the API origin in connect/img/media and never in frame-src', () => {
    const csp = buildAdminCsp({ api: 'https://api.example.com', self: 'https://admin.example.com' });
    for (const name of ['connect-src', 'img-src', 'media-src']) {
      expect(directive(csp, name)).toContain('https://api.example.com');
    }
    expect(directive(csp, 'frame-src')).not.toContain('https://api.example.com');
  });

  it('allows the web origin for previews (frame) and its assets (img/font)', () => {
    const csp = buildAdminCsp({ web: 'https://site.example.com', self: 'https://admin.example.com' });
    expect(directive(csp, 'frame-src')).toContain('https://site.example.com');
    expect(directive(csp, 'img-src')).toContain('https://site.example.com');
    expect(directive(csp, 'font-src')).toContain('https://site.example.com');
    expect(directive(csp, 'connect-src')).toContain('https://site.example.com');
  });

  it('does not repeat the Admin origin (already covered by \'self\')', () => {
    const csp = buildAdminCsp({
      api: 'https://admin.example.com',
      web: 'https://admin.example.com',
      self: 'https://admin.example.com',
    });
    expect(directive(csp, 'connect-src')).toBe("connect-src 'self'");
    expect(directive(csp, 'frame-src')).toBe("frame-src 'self'");
  });

  it('never allows unsafe-inline for scripts and keeps the Astro bootstrap mechanism', () => {
    const csp = buildAdminCsp({});
    expect(directive(csp, 'script-src')).not.toContain('unsafe-inline');
    expect(directive(csp, 'script-src')).toContain("'wasm-unsafe-eval'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(directive(csp, 'default-src')).toBe("default-src 'self'");
  });
});
