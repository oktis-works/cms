// @oktis-works/cms - Scaffold sources for compiled themes (Solid-only)
//
// These files are written verbatim by `okcms theme:create`.
// They are intentionally self-contained and mirror the public template keys.

export const TEMPLATE_KEYS = ['home', 'index', 'single', 'page', 'archive', '404'] as const;

function packageJson(name: string): string {
  const framework = {
    dependencies: {
      'solid-js': '^1.9.0',
      '@oktis-works/cms/sdk/theme': '^1.0.0',
    },
    devDependencies: {
      'vite-plugin-solid': '^2.11.0',
      vite: '^8.0.0',
      typescript: '5.7.3',
    },
  };

  return JSON.stringify(
    {
      name: `okcms-theme-${name}`,
      version: '0.1.0',
      private: true,
      type: 'module',
      scripts: {
        build: 'okcms theme:build --name ' + name,
        'build:standalone': 'vite build',
        dev: 'vite build --watch',
      },
      ...framework,
    },
    null,
    2
  );
}

function tsconfig(): string {
  return JSON.stringify(
    {
      compilerOptions: {
        target: 'ES2022',
        module: 'ESNext',
        moduleResolution: 'Bundler',
        lib: ['ES2022', 'DOM'],
        strict: true,
        skipLibCheck: true,
        esModuleInterop: true,
        resolveJsonModule: true,
        isolatedModules: true,
        noEmit: true,
        jsx: 'preserve',
        jsxImportSource: 'solid-js',
      },
      include: ['*.tsx', 'src/**/*.ts', 'src/**/*.tsx'],
    },
    null,
    2
  );
}

function viteConfig(): string {
  return [
    "import { defineConfig } from 'vite';",
    "import solid from 'vite-plugin-solid';",
    "import { fileURLToPath } from 'node:url';",
    '',
    'export default defineConfig({',
    '  plugins: [solid()],',
    '  build: {',
    "    ssr: fileURLToPath(new URL('./src/entry-server.tsx', import.meta.url)),",
    "    outDir: 'dist/server',",
    '    emptyOutDir: true,',
    "    target: 'node22',",
    "    rollupOptions: { output: { format: 'esm', entryFileNames: 'entry.js' } },",
    '  },',
    '  ssr: { noExternal: true },',
    '});',
    '',
  ].join('\n');
}

const PAGES: Record<string, string> = {
  home: `import { For } from 'solid-js';
import type { ThemePageData } from '@oktis-works/cms/sdk/theme';

export default function Home(props: ThemePageData) {
  const theme = (props.settings.theme ?? {}) as Record<string, unknown>;
  return (
    <main class="site">
      <header class="site-header">
        <h1>{String(theme.siteTitle ?? props.site.title)}</h1>
        <p>{props.site.description}</p>
      </header>
      <section class="listing">
        <For each={props.items}>
          {(item) => (
            <article class="card">
              <h2><a href={\`/\${String(item.slug)}\`}>{String(item.title ?? '')}</a></h2>
              {item.excerpt ? <p>{String(item.excerpt)}</p> : null}
            </article>
          )}
        </For>
      </section>
    </main>
  );
}
`,
  index: `import type { ThemePageData } from '@oktis-works/cms/sdk/theme';

export default function Index(props: ThemePageData) {
  return (
    <main class="site page">
      <h1>{props.page.title}</h1>
      <div class="entry-content" innerHTML={String(props.content.html ?? '')} />
    </main>
  );
}
`,
  single: `import type { ThemePageData } from '@oktis-works/cms/sdk/theme';

export default function Single(props: ThemePageData) {
  return (
    <article class="site single">
      <h1>{props.page.title}</h1>
      <div class="entry-content" innerHTML={String(props.content.html ?? '')} />
    </article>
  );
}
`,
  page: `import type { ThemePageData } from '@oktis-works/cms/sdk/theme';

export default function Page(props: ThemePageData) {
  return (
    <main class="site page">
      <h1>{props.page.title}</h1>
      <div class="entry-content" innerHTML={String(props.content.html ?? '')} />
    </main>
  );
}
`,
  archive: `import { For } from 'solid-js';
import type { ThemePageData } from '@oktis-works/cms/sdk/theme';

export default function Archive(props: ThemePageData) {
  return (
    <main class="site archive">
      <h1>{props.page.title}</h1>
      <section class="listing">
        <For each={props.items}>
          {(item) => (
            <article class="card">
              <h2><a href={\`/\${String(item.slug)}\`}>{String(item.title ?? '')}</a></h2>
              {item.excerpt ? <p>{String(item.excerpt)}</p> : null}
            </article>
          )}
        </For>
      </section>
    </main>
  );
}
`,
  '404': `export default function NotFound() {
  return (
    <main class="site not-found">
      <h1>404</h1>
      <p>Page not found.</p>
    </main>
  );
}
`,
};

function entryServer(): string {
  const imports = TEMPLATE_KEYS.map((key) => {
    const symbol = key === '404' ? 'NotFound' : key.charAt(0).toUpperCase() + key.slice(1);
    return `import ${symbol} from '../${key}';`;
  }).join('\n');

  const mapping = TEMPLATE_KEYS.map((key) => {
    const symbol = key === '404' ? 'NotFound' : key.charAt(0).toUpperCase() + key.slice(1);
    return `  '${key}': ${symbol},`;
  }).join('\n');

  return `${imports}
import { renderToString } from 'solid-js/web';
import type { Component } from 'solid-js';
import type { ThemePageData, ThemeRenderContext, ThemeRenderOutput, ThemeSdkBridge } from '@oktis-works/cms/sdk/theme';

const templates: Record<string, Component<ThemePageData>> = {
${mapping}
};

export const templateKeys = Object.keys(templates);

export function render(
  key: string,
  data: ThemePageData,
  _ctx: ThemeRenderContext,
  _sdk: ThemeSdkBridge
): ThemeRenderOutput {
  const Component = templates[key] ?? templates['404'];
  return { html: renderToString(() => <Component {...data} />) };
}
`;
}

export function compiledThemeFiles(name: string): Record<string, string> {
  const files: Record<string, string> = {
    'package.json': packageJson(name),
    'tsconfig.json': tsconfig(),
    'vite.config.ts': viteConfig(),
    'src/entry-server.tsx': entryServer(),
  };
  for (const key of TEMPLATE_KEYS) {
    files[`${key}.tsx`] = PAGES[key]!;
  }
  return files;
}