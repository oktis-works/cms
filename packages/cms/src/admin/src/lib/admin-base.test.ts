import { describe, expect, it } from 'vitest';

import { adminBase, adminHref } from './admin-base';

describe('adminBase', () => {
  it('detects the /admin mount for the SPA and its deep links', () => {
    expect(adminBase('/admin')).toBe('/admin');
    expect(adminBase('/admin/')).toBe('/admin');
    expect(adminBase('/admin/login')).toBe('/admin');
  });

  it('returns an empty base when the SPA is served from the root', () => {
    expect(adminBase('/')).toBe('');
    expect(adminBase('/login')).toBe('');
  });
});

describe('adminHref', () => {
  it('prefixes internal paths with the mount base', () => {
    expect(adminHref('/login', '/admin')).toBe('/admin/login');
    expect(adminHref('/settings/general', '/admin')).toBe('/admin/settings/general');
    expect(adminHref('/', '/admin')).toBe('/admin/');
    expect(adminHref('media', '/admin')).toBe('/admin/media');
  });

  it('does not double-prefix an already mounted path', () => {
    expect(adminHref('/admin/login', '/admin')).toBe('/admin/login');
    expect(adminHref('/admin', '/admin')).toBe('/admin');
  });

  it('leaves root-mounted and external URLs untouched', () => {
    expect(adminHref('/login', '')).toBe('/login');
    expect(adminHref('https://example.com/login', '/admin')).toBe('https://example.com/login');
    expect(adminHref('#section', '/admin')).toBe('#section');
  });
});
