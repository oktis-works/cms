import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { fileURLToPath } from 'node:url';
import { buildTheme, verifyThemeBuild, watchTheme, type ThemeWatchEvent } from './index.js';
import type { ThemeBuildManifest } from '../../server/modules/themes/runtime/index.js';
import { readThemeBuild, validateThemeBuild } from '../../server/modules/themes/runtime/index.js';
import type { ThemePageData } from '../../sdk/theme/index.js';

let root: string;
let dir: string;
const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../..');

const pageData: ThemePageData = {
  site: { title: 'Built Site', description: '', theme: { siteTitle: 'Built Site' } },
  page: {
    title: 'Built', description: '', template: 'home.tsx', type: 'page', slug: 'built',
    url: '/built', hubBase: '', itemPath: '', canonicalPath: '/built',
    isPageForPosts: false, isFrontPage: false,
  },
  content: {}, fields: {}, record: {}, items: [],
  menus: { all: [], bySlug: {} }, contentTypes: [], taxonomies: [], terms: {},
  settings: {},
  themeData: { menus: { all: [], bySlug: {} }, contentTypes: [], taxonomies: [], terms: {}, settings: {} },
};

function writeBase(): void {
  dir = join(root, 'solid-theme');
  mkdirSync(join(dir, 'src'), { recursive: true });
  mkdirSync(join(dir, 'dist'), { recursive: true });
  mkdirSync(join(dir, 'node_modules'), { recursive: true });

  const solidJsSource = join(repositoryRoot, 'node_modules', '.bun', 'solid-js@1.9.20', 'node_modules', 'solid-js');
  const solidJsTarget = join(dir, 'node_modules', 'solid-js');
  symlinkSync(solidJsSource, solidJsTarget, 'junction');

  writeFileSync(join(dir, 'package.json'), JSON.stringify({
    name: 'solid-theme',
    private: true,
    dependencies: { 'solid-js': '1', '@oktis-works/cms/sdk/theme': '1' },
  }));
  writeFileSync(join(dir, 'dist', 'theme.css'), `[data-theme="solid-theme"] main{color:red}`);
  writeFileSync(join(dir, 'theme.json'), JSON.stringify({
    name: 'solid-theme',
    version: '1.0.0',
    type: 'theme',
    render: { engine: 'solid', apiVersion: 2, hydration: 'none', entry: 'src/entry-server.tsx' },
  }));
  writeFileSync(join(dir, 'home.tsx'), `export default function Home(props: any) { return <main><h1>{props.page.title}</h1></main>; }`);
  writeFileSync(
    join(dir, 'src', 'entry-server.tsx'),
    [
      "import { renderToString } from 'solid-js/web';",
      "import Home from '../home';",
      'export const templateKeys = ["home"];',
      'export function render(key, data) { return { html: renderToString(() => <Home {...data} />) }; }',
      '',
    ].join('\n')
  );
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'okcms-builder-'));
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe('buildTheme — compiled engines', () => {
  it('builds a Solid SSR artifact and renders it', async () => {
    writeBase();
    const result = await buildTheme({ themesRoot: root, themeName: 'solid-theme' });

    expect(result.engine).toBe('solid');
    expect(result.templates).toEqual(['home']);
    expect(result.buildId).toBeDefined();
    expect(result.warnings).toEqual([]);
    expect(result.styleReport).toBeDefined();
    expect(result.styleReport!.entry).toBeNull();

    // Render the home template and verify HTML output
    const manifest = readThemeBuild(join(root, 'solid-theme'));
    const generation = manifest.buildId.replace(/[^A-Za-z0-9_-]/g, '_');
    const serverEntry = join(root, 'solid-theme', 'dist', '.versions', generation, 'server', 'entry.js');
    const { render } = await import(`${pathToFileURL(serverEntry).href}?t=${Date.now()}`);
    const { html } = await render('home', pageData);
    expect(html).toContain('<h1>Built</h1>');
  });

  it('repairs a theme tsconfig that extends a missing file', async () => {
    const dir = join(root, 'solid-theme');
    mkdirSync(join(dir, 'src'), { recursive: true });
    mkdirSync(join(dir, 'dist'), { recursive: true });
    mkdirSync(join(dir, 'node_modules'), { recursive: true });

    const solidJsSource = join(repositoryRoot, 'node_modules', '.bun', 'solid-js@1.9.20', 'node_modules', 'solid-js');
    const solidJsTarget = join(dir, 'node_modules', 'solid-js');
    symlinkSync(solidJsSource, solidJsTarget, 'dir');

    writeFileSync(join(dir, 'package.json'), JSON.stringify({
      name: 'solid-theme',
      private: true,
      dependencies: { 'solid-js': '1', '@oktis-works/cms/sdk/theme': '1' },
    }));
    writeFileSync(join(dir, 'dist', 'theme.css'), `[data-theme="solid-theme"] main{color:red}`);
    writeFileSync(join(dir, 'theme.json'), JSON.stringify({
      name: 'solid-theme',
      version: '1.0.0',
      type: 'theme',
      render: { engine: 'solid', apiVersion: 2, hydration: 'none', entry: 'src/entry-server.tsx' },
    }));
    writeFileSync(join(dir, 'home.tsx'), `export default function Home(props: any) { return <main><h1>{props.page.title}</h1></main>; }`);
    writeFileSync(
      join(dir, 'src', 'entry-server.tsx'),
      [
        "import { renderToString } from 'solid-js/web';",
        "import Home from '../home';",
        'export const templateKeys = ["home"];',
        'export function render(key, data) { return { html: renderToString(() => <Home {...data} />) }; }',
        '',
      ].join('\n')
    );
    writeFileSync(
      join(dir, 'tsconfig.json'),
      JSON.stringify({
        extends: './missing.json',
        compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'bundler' },
      })
    );

    const result = await buildTheme({ themesRoot: root, themeName: 'solid-theme' });
    expect(result.warnings).toContainEqual(expect.stringContaining('Repaired tsconfig.json'));
    expect(result.engine).toBe('solid');
  });

  it('preserves the manifest-declared stylesheet at dist/theme.css', async () => {
    writeBase();
    const result = await buildTheme({ themesRoot: root, themeName: 'solid-theme' });
    expect(result.engine).toBe('solid');
    expect(existsSync(join(root, 'solid-theme', 'dist', 'theme.css'))).toBe(true);
    expect(readFileSync(join(root, 'solid-theme', 'dist', 'theme.css'), 'utf8')).toContain('color:red');
  });

  it('builds an islands client entry when hydration is islands', async () => {
    const dir = join(root, 'solid-theme-islands');
    mkdirSync(join(dir, 'src'), { recursive: true });
    mkdirSync(join(dir, 'dist'), { recursive: true });
    mkdirSync(join(dir, 'node_modules'), { recursive: true });

    const solidJsSource = join(repositoryRoot, 'node_modules', '.bun', 'solid-js@1.9.20', 'node_modules', 'solid-js');
    const solidJsTarget = join(dir, 'node_modules', 'solid-js');
    symlinkSync(solidJsSource, solidJsTarget, 'dir');

    writeFileSync(join(dir, 'package.json'), JSON.stringify({
      name: 'solid-theme-islands',
      private: true,
      dependencies: { 'solid-js': '1', '@oktis-works/cms/sdk/theme': '1' },
    }));
    writeFileSync(join(dir, 'dist', 'theme.css'), `[data-theme="solid-theme-islands"] main{color:red}`);
    writeFileSync(
      join(dir, 'theme.json'),
      JSON.stringify({
        name: 'solid-theme-islands',
        version: '1.0.0',
        type: 'theme',
        render: { engine: 'solid', apiVersion: 2, hydration: 'islands', entry: 'src/entry-server.tsx' },
      })
    );
    writeFileSync(join(dir, 'home.tsx'), `export default function Home(props: any) { return <main><h1>{props.page.title}</h1></main>; }`);
    writeFileSync(
      join(dir, 'src', 'entry-server.tsx'),
      [
        "import { renderToString } from 'solid-js/web';",
        "import Home from '../home';",
        'export const templateKeys = ["home"];',
        'export function render(key, data) { return { html: renderToString(() => <Home {...data} />) }; }',
        '',
      ].join('\n')
    );
    writeFileSync(
      join(dir, 'src', 'entry-client.tsx'),
      [
        "import { hydrate as hydrateRoot } from 'solid-js/web';",
        "import Home from '../home';",
        'export const templateKeys = ["home"];',
        'export function hydrate(key, data) { hydrateRoot(() => <Home {...data} />, document.getElementById(key)!); }',
        '',
      ].join('\n')
    );

    const result = await buildTheme({ themesRoot: root, themeName: 'solid-theme-islands' });
    expect(result.engine).toBe('solid');
    expect(result.client).toHaveProperty('main');
    expect(result.client.main).toMatch(/dist\/.versions\/[^/]+\/client\/entry\.js$/);
  });

  it('watchTheme rebuilds after a source change', async () => {
    writeBase();
    const events: any[] = [];
    const stop = await watchTheme(
      { themesRoot: root, themeName: 'solid-theme' },
      (event) => events.push(event)
    );

    // Wait for initial build
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Initial build timeout')), 10000);
      const check = () => {
        if (events.some(e => e.type === 'build' && e.result)) {
          clearTimeout(timeout);
          resolve();
        } else {
          setTimeout(check, 100);
        }
      };
      check();
    });

    // Modify a source file
    writeFileSync(join(root, 'solid-theme', 'home.tsx'), `export default function Home(props: any) { return <main><h1>Updated</h1></main>; }`);
    // Small delay to ensure mtime changes
    await new Promise(r => setTimeout(r, 500));

    // Wait for rebuild
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(new Error('Rebuild timeout')), 10000);
      const check = () => {
        if (events.filter(e => e.type === 'build' && e.result).length >= 2) {
          clearTimeout(timeout);
          resolve();
        } else {
          setTimeout(check, 100);
        }
      };
      check();
    });

    const buildEvents = events.filter(e => e.type === 'build' && e.result);
    console.log('Build events:', buildEvents.length);
    expect(buildEvents.length).toBeGreaterThanOrEqual(2);

    stop();
  });

  it('keeps the previous valid artifact when a rebuild fails', async () => {
    writeBase();
    const result1 = await buildTheme({ themesRoot: root, themeName: 'solid-theme' });
    const buildId1 = result1.buildId;
    expect(buildId1).toBeDefined();

    // Corrupt the theme to make build fail
    writeFileSync(join(root, 'solid-theme', 'src', 'entry-server.tsx'), 'invalid code {');

    await expect(buildTheme({ themesRoot: root, themeName: 'solid-theme' })).rejects.toThrow();

    // The previous build should still be valid - check that theme-build.json still has the original buildId
    const manifest = readThemeBuild(join(root, 'solid-theme'));
    expect(manifest.buildId).toBe(buildId1);
  });
});