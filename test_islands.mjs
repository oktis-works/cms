import { mkdirSync, writeFileSync, rmSync, existsSync, readFileSync, mkdtempSync, symlinkSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';
const fs = require('node:fs');

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const repositoryRoot = resolve(__dirname, '..');
const root = mkdtempSync(join(tmpdir(), 'okcms-test-'));
const dir = join(root, 'solid-theme-islands');
mkdirSync(join(dir, 'src'), { recursive: true });
mkdirSync(join(dir, 'dist'), { recursive: true });
mkdirSync(join(dir, 'node_modules'), { recursive: true });

const solidJsSource = join(repositoryRoot, 'node_modules', '.bun', 'solid-js@1.9.20', 'node_modules', 'solid-js');
const solidJsTarget = join(dir, 'node_modules', 'solid-js');
symlinkSync(solidJsSource, solidJsTarget, 'junction');

writeFileSync(join(dir, 'package.json'), JSON.stringify({
  name: 'solid-theme-islands',
  private: true,
  dependencies: { 'solid-js': '1', '@oktis-works/theme-sdk': '1' },
}));
writeFileSync(join(dir, 'dist', 'theme.css'), '[data-theme="solid-theme-islands"] main{color:red}');
writeFileSync(
  join(dir, 'theme.json'),
  JSON.stringify({
    name: 'solid-theme-islands',
    version: '1.0.0',
    type: 'theme',
    render: { engine: 'solid', apiVersion: 2, hydration: 'islands', entry: 'src/entry-server.tsx' },
  })
);
writeFileSync(join(dir, 'home.tsx'), `export default function Home(props) { return <main><h1>{props.page.title}</h1></main>; }`);
writeFileSync(join(dir, 'src', 'entry-server.tsx'), [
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

const { buildTheme } = await import('./packages/cms/src/cli/theme-builder/index.js');

console.log('First build...');
const result1 = await buildTheme({ themesRoot: root, themeName: 'solid-theme-islands' });
console.log('Result1:', JSON.stringify(result1, null, 2));

rmSync(root, { recursive: true, force: true });
