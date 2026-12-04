import { describe, expect, it } from 'vitest';
import { resolveWebAppBaseUrlFrom } from './web-url';

describe('resolveWebAppBaseUrlFrom', () => {
  it('prefers the build-time value when present', () => {
    expect(
      resolveWebAppBaseUrlFrom({
        buildUrl: 'https://build.example.com',
        metaUrl: 'https://meta.example.com',
        origin: 'https://admin.example.com',
      }),
    ).toBe('https://build.example.com');
  });

  it('reads the runtime meta tag when the build value is empty (published package)', () => {
    expect(
      resolveWebAppBaseUrlFrom({
        buildUrl: '',
        metaUrl: 'https://site.example.com',
        origin: 'https://admin.example.com',
      }),
    ).toBe('https://site.example.com');
  });

  it('derives the web port from the API URL as a last resort', () => {
    expect(resolveWebAppBaseUrlFrom({ apiUrl: 'http://localhost:3000' })).toBe('http://localhost:3001');
    expect(resolveWebAppBaseUrlFrom({ apiUrl: 'http://localhost:8080' })).toBe('http://localhost:8081');
    // Without a port there is nothing to derive: keep the Admin origin instead of
    // guessing that the API host also serves the site.
    expect(
      resolveWebAppBaseUrlFrom({ apiUrl: 'https://api.example.com', origin: 'https://admin.example.com' }),
    ).toBe('https://admin.example.com');
  });

  it('keeps a relative value on the Admin origin', () => {
    expect(
      resolveWebAppBaseUrlFrom({ metaUrl: '/site', origin: 'https://admin.example.com' }),
    ).toBe('https://admin.example.com/site');
  });

  it('falls back to the dev default, then to the current origin', () => {
    expect(resolveWebAppBaseUrlFrom({ isDev: true, origin: 'http://localhost:3011' })).toBe(
      'http://localhost:3001',
    );
    expect(resolveWebAppBaseUrlFrom({ origin: 'https://admin.example.com' })).toBe(
      'https://admin.example.com',
    );
  });

  it('strips trailing slashes and surrounding whitespace', () => {
    expect(resolveWebAppBaseUrlFrom({ metaUrl: ' https://site.example.com/ ' })).toBe(
      'https://site.example.com',
    );
  });
});
