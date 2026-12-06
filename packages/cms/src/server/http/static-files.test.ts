import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Hono } from 'hono';

import { serveAdminStatic, serveThemeStatic } from './static-files.js';

let dir: string;
let adminDir: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'okcms-static-'));
  adminDir = join(dir, 'admin');
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

function adminApp(adminDir: string | null): Hono {
  const app = new Hono();
  app.get('/admin', (c) => serveAdminStatic(c, adminDir));
  app.get('/admin/*', (c) => serveAdminStatic(c, adminDir));
  return app;
}

describe('serveAdminStatic', () => {
  beforeEach(() => {
    mkdirSync(adminDir, { recursive: true });
    writeFileSync(join(adminDir, 'index.html'), '<!doctype html><div id="app"></div>');
    mkdirSync(join(adminDir, 'assets'));
    writeFileSync(join(adminDir, 'assets', 'main-abc123.js'), 'console.log("admin")');
  });

  it('redirects /admin to /admin/ so the SPA base is canonical', async () => {
    const res = await adminApp(adminDir).request('http://localhost/admin');

    expect(res.status).toBe(308);
    expect(res.headers.get('location')).toBe('/admin/');
  });

  it('serves the built index.html at /admin/', async () => {
    const res = await adminApp(adminDir).request('http://localhost/admin/');


    expect(res.status).toBe(200);
    expect(await res.text()).toContain('<div id="app"></div>');
    expect(res.headers.get('content-type')).toContain('text/html');
  });

  it('serves hashed assets with the JavaScript content type and immutable cache', async () => {
    const res = await adminApp(adminDir).request('http://localhost/admin/assets/main-abc123.js');

    expect(res.status).toBe(200);
    expect(await res.text()).toBe('console.log("admin")');
    expect(res.headers.get('content-type')).toContain('text/javascript');
    expect(res.headers.get('cache-control')).toContain('immutable');
  });

  it('falls back to index.html for client-side routes', async () => {
    const res = await adminApp(adminDir).request('http://localhost/admin/settings/general');

    expect(res.status).toBe(200);
    expect(await res.text()).toContain('<div id="app"></div>');
  });

  it('returns 404 for a missing asset instead of index.html', async () => {
    const res = await adminApp(adminDir).request('http://localhost/admin/assets/gone.js');

    expect(res.status).toBe(404);
    expect(await res.text()).not.toContain('<div id="app">');
  });

  it('rejects a traversal attempt outside the admin directory', async () => {
    writeFileSync(join(dir, 'secret.txt'), 'top secret');
    const res = await adminApp(adminDir).request('http://localhost/admin/%2e%2e/secret.txt');

    expect(res.status).toBe(404);
    expect(await res.text()).not.toContain('top secret');
  });

  it('answers 503 (not 404) when the Admin was never built', async () => {
    const res = await adminApp(null).request('http://localhost/admin/');

    expect(res.status).toBe(503);
    expect(await res.text()).toContain('run `bun run build`');
  });
});

describe('serveThemeStatic', () => {
  function themeApp(themesRoot: string): Hono {
    const app = new Hono();
    app.get('/themes/*', (c) => serveThemeStatic(c, themesRoot));
    return app;
  }

  it('serves compiled theme assets with their content type', async () => {
    mkdirSync(join(dir, 'my-theme', 'dist'), { recursive: true });
    writeFileSync(join(dir, 'my-theme', 'dist', 'theme.css'), 'body{color:red}');

    const res = await themeApp(dir).request('http://localhost/themes/my-theme/dist/theme.css?v=abc');

    expect(res.status).toBe(200);
    expect(await res.text()).toBe('body{color:red}');
    expect(res.headers.get('content-type')).toContain('text/css');
    expect(res.headers.get('cache-control')).toContain('immutable');
  });

  it('rejects assets outside dist/ and public/', async () => {
    mkdirSync(join(dir, 'my-theme', 'src'), { recursive: true });
    writeFileSync(join(dir, 'my-theme', 'src', 'theme.css'), 'body{color:red}');

    const res = await themeApp(dir).request('http://localhost/themes/my-theme/src/theme.css');

    expect(res.status).toBe(404);
  });

  it('rejects traversal and unknown themes', async () => {
    mkdirSync(join(dir, 'my-theme', 'dist'), { recursive: true });
    writeFileSync(join(dir, 'my-theme', 'dist', 'theme.css'), 'ok');

    const traversal = await themeApp(dir).request(
      'http://localhost/themes/my-theme/dist/%2e%2e/%2e%2e/secret.txt'
    );
    const unknown = await themeApp(dir).request('http://localhost/themes/nope/dist/theme.css');

    expect(traversal.status).toBe(404);
    expect(unknown.status).toBe(404);
  });
});
