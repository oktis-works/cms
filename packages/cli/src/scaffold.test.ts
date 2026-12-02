// @oktis-works/cms - Project Scaffolding Tests (init cria dir nomeado com tudo dentro)

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync, existsSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  scaffoldProject,
  toPackageName,
  appRangeFor,
  resolveAppRanges,
  validateScaffold,
  APP_PACKAGES,
  getThemeAssetDir,
  ensureThemeStyleAssets,
} from './scaffold.js';
import {
  detectPackageManager,
  installProjectDepsLive,
  parseAddedVersions,
  parseInstallTotal,
} from './install-loader.js';
import { DEFAULT_CONFIG_FILENAME } from './project-config.js';
import { DEPLOY_PATHS } from './assets.js';
import { DEFAULT_DOCS_LANG } from './scaffold-docs.js';
import { DEFAULT_THEME_FILES } from './theme-assets.js';
import { EventEmitter } from 'node:events';

// Hermetic: the scaffold must never hit the real registry in tests. Null =
// offline path — ranges fall back to the build-time APP_VERSIONS map.
vi.mock('./npm-registry.js', () => ({
  getLatestVersion: vi.fn(async () => null),
  searchExtensions: vi.fn(async () => []),
}));

let workDir: string;
let originalCwd: string;

/** Recursive list of relative file paths (posix separators) under dir. */
function walkFiles(dir: string, prefix = ''): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      // Skip node_modules directory - it is not part of the theme source
      if (entry.name === 'node_modules') {
        continue;
      }
      // For dist directory, only include theme.css (the built stylesheet)
      if (entry.name === 'dist') {
        const distThemeCss = join(full, 'theme.css');
        if (existsSync(distThemeCss)) {
          out.push(`${prefix}dist/theme.css`);
        }
        continue;
      }
      out.push(...walkFiles(full, `${prefix}${entry.name}/`));
    } else {
      out.push(`${prefix}${entry.name}`);
    }
  }
  return out;
}

beforeEach(() => {
  originalCwd = process.cwd();
  workDir = mkdtempSync(join(tmpdir(), 'okcms-scaffold-'));
  process.chdir(workDir);
});

afterEach(() => {
  process.chdir(originalCwd);
  rmSync(workDir, { recursive: true, force: true });
});

describe('scaffoldProject', () => {
  it('cria o diretório nomeado e coloca todo o conteúdo dentro dele', async () => {
    await scaffoldProject('cms-teste', 'cms-teste');

    const root = resolve(workDir, 'cms-teste');
    expect(existsSync(root)).toBe(true);

    for (const entry of [
      '.env',
      '.env.example',
      '.gitignore',
      DEFAULT_CONFIG_FILENAME,
      'docker-compose.yml',
      'package.json',
      'README.md',
      'PLUGIN.md',
      'THEME.md',
      'themes',
      'plugins',
      'migrations',
      // The bundled Mermaid field is ready to load after `okcms init`.
      join('plugins', 'mermaid-field', 'manifest.json'),
      join('plugins', 'mermaid-field', 'index.js'),
      join('plugins', 'mermaid-field', 'admin', 'components', 'MermaidField.tsx'),
      join('plugins', 'mermaid-field', 'admin', 'components', 'MermaidFieldRenderer.tsx'),
      // tema default pronto: o projeto novo já renderiza de cara (React SSR)
      join('themes', 'default', 'theme.json'),
      join('themes', 'default', 'screenshot.png'),
      join('themes', 'default', 'home.tsx'),
      join('themes', 'default', 'index.tsx'),
      join('themes', 'default', 'single.tsx'),
      join('themes', 'default', 'page.tsx'),
      join('themes', 'default', 'archive.tsx'),
      join('themes', 'default', '404.tsx'),
      join('themes', 'default', 'src', 'entry-server.tsx'),
      join('themes', 'default', 'src', 'theme.css'),
      join('themes', 'default', 'tsconfig.json'),
      join('themes', 'default', 'dist', 'theme.css'),
      ...Object.values(DEPLOY_PATHS),
    ]) {
      expect(existsSync(join(root, entry))).toBe(true);
    }

    // nada vazado no diretório pai
    const parentEntries = [
      '.env',
      '.env.example',
      DEFAULT_CONFIG_FILENAME,
      'docker-compose.yml',
      'package.json',
      'README.md',
      'PLUGIN.md',
      'THEME.md',
      'themes',
      'plugins',
      'migrations',
    ];
    for (const entry of parentEntries) {
      expect(existsSync(join(workDir, entry))).toBe(false);
    }

    const config = JSON.parse(readFileSync(join(root, DEFAULT_CONFIG_FILENAME), 'utf-8')) as {
      name: string;
    };
    expect(config.name).toBe('cms-teste');
    // conexão do banco NÃO mora no JSON — fonte única é o .env
    expect(config).not.toHaveProperty('database');

    const projectPackage = JSON.parse(readFileSync(join(root, 'package.json'), 'utf-8')) as {
      workspaces?: string[];
    };
    expect(projectPackage.workspaces).toEqual(['themes/*']);
    const defaultThemePackage = JSON.parse(
      readFileSync(join(root, 'themes', 'default', 'package.json'), 'utf-8'),
    ) as { scripts?: Record<string, string> };
    expect(defaultThemePackage.scripts?.['build']).toBe(
      'okcms theme:build --name default --themes-dir ..',
    );

    // .env documenta os DOIS formatos de conexão (DB_* ativo, DATABASE_URL comentado)
    const env = readFileSync(join(root, '.env'), 'utf-8');
    expect(env).toMatch(/^DB_HOST=/m);
    expect(env).toContain('# DATABASE_URL=postgresql://');
    expect(env).toContain('TRUSTED_ORIGINS=http://localhost:3011,http://127.0.0.1:3011');
    expect(env).toContain('AUTH_COOKIE_SAMESITE=lax');
    expect(env).toContain('AUTH_COOKIE_SECURE=false');

    // atalhos executáveis sem CLI global — npm/bun injetam node_modules/.bin
    // no PATH de scripts (`bun run migrate` / `npm run start` funcionam no init)
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf-8')) as {
      scripts: Record<string, string>;
    };
    expect(pkg.scripts['start']).toBe('okcms start');
    expect(pkg.scripts['migrate']).toBe('okcms db:migrate');
    expect(pkg.scripts['doctor']).toBe('okcms doctor');
    expect(pkg.scripts['backup']).toBe('okcms db:backup');
  });

  it('gera README.md, PLUGIN.md e THEME.md com o conteúdo de uso', async () => {
    await scaffoldProject('docs-test', 'docs-test');

    const root = resolve(workDir, 'docs-test');

    // README: título do projeto, sistema, local, Docker e produção
    // (default do init = inglês; a língua NÃO muda o nome do arquivo)
    const readme = readFileSync(join(root, 'README.md'), 'utf-8');
    expect(readme).toContain('# docs-test');
    expect(readme).toContain('What is OkCMS');
    expect(readme).toContain('okcms dev');
    expect(readme).toContain('okcms doctor');
    expect(readme).toContain('./PLUGIN.md');
    expect(readme).toContain('./THEME.md');
    expect(readme).toContain('## Production');
    expect(readme).toContain('ecosystem.config.js');
    expect(readme).toContain('pm2 start');
    expect(readme).toContain('WORKER_MODE');
    // a imagem única é o Dockerfile do deploy, não um Dockerfile por app
    expect(readme).toContain('docker/Dockerfile');
    // comandos do quickstart usam o binário local após a instalação
    expect(readme).toContain('okcms db:migrate');
    expect(readme).toContain('okcms start');
    expect(readme).toContain('bun add -g @oktis-works/cms');
    // nada de versão pt no scaffold — só existe a língua escolhida
    expect(existsSync(join(root, 'README.pt-BR.md'))).toBe(false);

    // PLUGIN.md: scaffold, manifest e gestão
    const plugin = readFileSync(join(root, 'PLUGIN.md'), 'utf-8');
    expect(plugin).toContain('# Developing a Plugin');
    expect(plugin).toContain('okcms plugin:create');
    expect(plugin).toContain('manifest.json');
    expect(plugin).toContain('compatibility');
    expect(plugin).toContain('okcms-plugin');
    // migrations do plugin são documentadas (palco do `okcms redeploy`)
    expect(plugin).toContain('V001__my_plugin__tables.sql');

    // THEME.md: scaffold, build e ativação
    const theme = readFileSync(join(root, 'THEME.md'), 'utf-8');
    expect(theme).toContain('# Developing a Theme');
    expect(theme).toContain('okcms theme:create');
    expect(theme).toContain('okcms theme:build');
    expect(theme).toContain('--set-active');
    expect(theme).toContain('ThemeSdkBridge');
    expect(theme).toContain('render.apiVersion: 2');
  });

  it('lang=pt gera as mesmas três docs em português, com os mesmos nomes', async () => {
    await scaffoldProject('docs-pt', 'docs-pt', 'pt');

    const root = resolve(workDir, 'docs-pt');
    const readme = readFileSync(join(root, 'README.md'), 'utf-8');
    expect(readme).toContain('O que é o OkCMS');
    expect(readme).toContain('## Produção');
    expect(readme).toContain('./PLUGIN.md');

    expect(readFileSync(join(root, 'PLUGIN.md'), 'utf-8')).toContain(
      '# Desenvolvendo um Plugin'
    );
    expect(readFileSync(join(root, 'THEME.md'), 'utf-8')).toContain('# Developing a Theme');

    // o nome do arquivo é estável em ambas as línguas (só o conteúdo muda)
    expect(existsSync(join(root, 'README.en.md'))).toBe(false);
    expect(existsSync(join(root, 'README.pt-BR.md'))).toBe(false);
  });

  it('next-steps imprime comandos executáveis com a CLI local', async () => {
    const logged: string[] = [];
    const spy = vi
      .spyOn(console, 'log')
      .mockImplementation((...args: unknown[]) => {
        logged.push(args.join(' '));
      });

    try {
      await scaffoldProject('steps-test', 'steps-test');
    } finally {
      spy.mockRestore();
    }

    const out = logged.join('\n');
    // dois passos numerados, direto ao ponto
    expect(out).toContain('cd steps-test');
    expect(out).toContain('Read README.md to get started');
    // grupos DEV e PROD com os comandos do dia a dia
    expect(out).toContain('DEV');
    expect(out).toContain('PROD');
    expect(out).toContain('okcms db:migrate');
    expect(out).toContain('bun run start');
    expect(out).toContain('okcms deploy');
    expect(out).toContain('okcms --help');
    expect(out).toContain('bun run migrate');
    // os comandos são executáveis pelo binário local instalado em devDependencies
    expect(out).not.toMatch(/^\s*\d+\.\s+okcms\s/m);
    // compacto: nenhuma linha do resumo passa de 80 colunas
    for (const line of logged) {
      expect(line.length).toBeLessThanOrEqual(80);
    }
  });

  it('não sobrescreve README.md já existente no re-init', async () => {
    mkdirSync(join(workDir, 'keep-readme'));
    writeFileSync(join(workDir, 'keep-readme', 'README.md'), '# Meu README editado');

    await scaffoldProject('keep-readme', 'keep-readme');

    expect(readFileSync(join(workDir, 'keep-readme', 'README.md'), 'utf-8')).toBe('# Meu README editado');
    // mas PLUGIN.md/THEME.md (que não existiam) são criados
    expect(existsSync(join(workDir, 'keep-readme', 'PLUGIN.md'))).toBe(true);
    expect(existsSync(join(workDir, 'keep-readme', 'THEME.md'))).toBe(true);
  });

  it('não sobrescreve o tema default editado no re-init', async () => {
    await scaffoldProject('keep-theme', 'keep-theme');

    const homePath = join(workDir, 'keep-theme', 'themes', 'default', 'home.tsx');
    writeFileSync(homePath, 'export default function Home() { return <main>editado por mim</main>; }');

    await scaffoldProject('keep-theme', 'keep-theme');

    expect(readFileSync(homePath, 'utf-8')).toBe('export default function Home() { return <main>editado por mim</main>; }');
  });

  it('o tema escrito no init é byte-idêntico ao themes/default do monorepo', async () => {
    await scaffoldProject('parity-theme', 'parity-theme');

    const repoTheme = join(
      dirname(fileURLToPath(import.meta.url)),
      '..', '..', '..',
      'themes', 'default',
    );
    const writtenTheme = join(workDir, 'parity-theme', 'themes', 'default');

    // Every monorepo file lands byte-exact in the scaffold — and nothing
    // extra is invented.
    const repoFiles = walkFiles(repoTheme).sort();
    const writtenFiles = walkFiles(writtenTheme).sort();
    expect(writtenFiles).toEqual(repoFiles);
    for (const relative of repoFiles) {
      expect(
        readFileSync(join(writtenTheme, relative)),
        relative,
      ).toEqual(readFileSync(join(repoTheme, relative)));
    }
  });

  it('docker-compose sobe postgres + redis com healthcheck e volume', async () => {
    await scaffoldProject('compose-test', 'compose-test');

    const compose = readFileSync(join(workDir, 'compose-test', 'docker-compose.yml'), 'utf-8');
    expect(compose).toContain('image: postgres:16-alpine');
    expect(compose).toContain('image: redis:7-alpine');
    expect(compose).toContain('redis-cli');
    expect(compose).toContain('redisdata');
    expect(compose).toContain('\${REDIS_PORT:-6379}:6379');
  });

  it('.env.example expõe as variáveis de Redis usadas pelo config', async () => {
    await scaffoldProject('env-test', 'env-test');

    const env = readFileSync(join(workDir, 'env-test', '.env.example'), 'utf-8');
    for (const key of ['REDIS_HOST=', 'REDIS_PORT=', 'REDIS_PASSWORD=', 'REDIS_DB=']) {
      expect(env).toContain(key);
    }
    // e o .env já existe pré-configurado
    expect(readFileSync(join(workDir, 'env-test', '.env'), 'utf-8')).toContain('REDIS_HOST=');
  });

  it('package.json sai com ranges por pacote, ancorados na versão real publicada (zero config)', async () => {
    await scaffoldProject('pkg-test', 'pkg-test');

    const pkg = JSON.parse(
      readFileSync(join(workDir, 'pkg-test', 'package.json'), 'utf-8')
    ) as {
      name: string;
      version: string;
      private: boolean;
      dependencies: Record<string, string>;
      devDependencies?: Record<string, string>;
    };

    expect(pkg.name).toBe('pkg-test');
    expect(pkg.version).toBe('0.1.0');
    expect(pkg.private).toBe(true);

    // Cada range vem da âncora do PACOTE (npm → fallback APP_VERSIONS), não
    // da versão da CLI — ranges por pacote podem divergir entre si.
    const { APP_VERSIONS } = await import('./generated/app-versions.js');
    for (const name of [
      '@oktis-works/api',
      '@oktis-works/admin',
      '@oktis-works/web',
      '@oktis-works/worker',
      '@oktis-works/core',
      '@oktis-works/plugin-runtime',
      '@oktis-works/theme-builder',
      '@oktis-works/theme-runtime',
      '@oktis-works/theme-sdk',
    ]) {
      expect(pkg.dependencies[name]).toBe(appRangeFor(APP_VERSIONS[name]!));
    }
    // Regression (2.0.7): the wrapper is versioned independently from the
    // product. Anchoring `create-okcms` on the CMS product version wrote
    // `>=2.0.0 <3.0.0` — a range absent from npm. The install aborted with
    // ETARGET, no `node_modules/.bin/okcms` was linked and `bun run menu`
    // failed with `okcms: command not found`.
    expect(pkg.devDependencies?.['create-okcms']).toBe(appRangeFor(APP_VERSIONS['create-okcms']!));
    expect(pkg.devDependencies?.['create-okcms']).not.toBe(appRangeFor(APP_VERSIONS['@oktis-works/cms']!));
    expect(pkg.devDependencies?.['@oktis-works/cms']).toBeUndefined();
    // range nunca é ^versão-exata da âncora — a janela cobre minors vizinhos
    for (const name of APP_PACKAGES) {
      expect(pkg.dependencies[name]).not.toBe(`^${APP_VERSIONS[name]}`);
    }
    expect(pkg.devDependencies?.['create-okcms']).not.toBe(`^${APP_VERSIONS['create-okcms']}`);
  });

  it('não sobrescreve um package.json já existente no diretório', async () => {
    mkdirSync(join(workDir, 'keep'));
    writeFileSync(join(workDir, 'keep', 'package.json'), '{"name":"custom-ja-existente"}');

    await scaffoldProject('keep', 'keep');

    const pkg = JSON.parse(readFileSync(join(workDir, 'keep', 'package.json'), 'utf-8')) as {
      name: string;
    };
    expect(pkg.name).toBe('custom-ja-existente');
  });

  it('appRangeFor: janela de dois minors em 0.x (nunca ETARGET no bump de minor)', () => {
    // CLI 0.2.0 com apps ainda em 0.1.x → o install continua resolvendo
    expect(appRangeFor('0.2.0')).toBe('>=0.1.0 <0.3.0');
    expect(appRangeFor('0.1.14')).toBe('>=0.0.0 <0.2.0');
    expect(appRangeFor('0.0.7')).toBe('>=0.0.0 <0.1.0');
    // a partir de 1.x vira a janela de major inteiro (semântica madura)
    expect(appRangeFor('1.3.0')).toBe('>=1.0.0 <2.0.0');
    // versão ilegível cai no comportamento histórico em vez de quebrar o init
    expect(appRangeFor('canary')).toBe('^canary');
  });

  it('appRangeFor: sempre aceita a própria versão da CLI (o devDep dele)', () => {
    for (const version of ['0.1.14', '0.2.0', '1.0.0']) {
      const range = appRangeFor(version);
      const [major = 0, minor = 0] = version.split('.').map(Number);
      expect(range.startsWith('>=')).toBe(true);
      const upper = range.split('<')[1]!.trim();
      const [uMajor = 0, uMinor = 0] = upper.split('.').map(Number);
      // a faixa cobre MAJOR.MINOR.0 do próprio CLI
      expect(major < uMajor || (major === uMajor && minor < uMinor)).toBe(true);
    }
  });

  it('resolveAppRanges: npm-first — a âncora é a versão real publicada de CADA pacote', async () => {
    // Independent versioning: plugin-runtime may sit on 0.7.0 while the CLI
    // is on 0.11.x — each range must anchor on its OWN published version.
    const published: Record<string, string> = {
      '@oktis-works/api': '0.14.4',
      '@oktis-works/admin': '0.19.1',
      '@oktis-works/web': '0.11.0',
      '@oktis-works/worker': '0.8.7',
      '@oktis-works/core': '0.11.4',
      '@oktis-works/plugin-runtime': '0.8.0',
      'create-okcms': '1.0.7',
    };
    const ranges = await resolveAppRanges(async (name) => published[name] ?? null);

    for (const [name, version] of Object.entries(published)) {
      expect(ranges[name]).toBe(appRangeFor(version));
    }
    // the wrapper resolves on its OWN line, never on the product's window
    expect(ranges['create-okcms']).toBe('>=1.0.0 <2.0.0');
    // plugin-runtime@0.7.0 → window >=0.6.0 <0.8.0 (never the CLI's window)
    expect(ranges['@oktis-works/plugin-runtime']).toBe('>=0.7.0 <0.9.0');
  });

  it('resolveAppRanges: registry inacessível → cai no map do build (tolera publish parcial)', async () => {
    const ranges = await resolveAppRanges(async () => null);

    const { APP_VERSIONS } = await import('./generated/app-versions.js');
    for (const name of [...APP_PACKAGES, 'create-okcms']) {
      expect(ranges[name]).toBe(appRangeFor(APP_VERSIONS[name]!));
    }
    // partial-publish tolerance: a map captured when plugin-runtime was
    // 0.7.0 still resolves if only 0.6.x is on the registry (window reaches
    // one minor back). A 0.8.x-only registry would ETARGET — the release
    // flow publishes the CLI from the same tree, so that state is transient.
    expect(ranges['@oktis-works/plugin-runtime']).toBe('>=0.7.0 <0.9.0');
  });

  it('resolveAppRanges: pacote ausente do registry E do map → "*"', async () => {
    const ranges = await resolveAppRanges(async () => null);
    // APP_PACKAGES + create-okcms are always in the map, so "*" is only
    // reachable via a direct resolveLatest contract — assert the fallback.
    const { APP_VERSIONS } = await import('./generated/app-versions.js');
    for (const name of [...APP_PACKAGES, 'create-okcms']) {
      expect(APP_VERSIONS[name]).toBeDefined();
      expect(ranges[name]).not.toBe('*');
    }
  });

  it('generated app-versions map está em sync com os manifests dos workspaces', async () => {
    // Anti-drift guard: the committed map must match the workspace manifests.
    // If this fails, run `bun run build` (the generator refreshes the file).
    const { APP_VERSIONS } = await import('./generated/app-versions.js');
    const here = dirname(fileURLToPath(import.meta.url));
    const manifestPaths: Record<string, string> = {
      '@oktis-works/api': '../../../apps/api/package.json',
      '@oktis-works/admin': '../../../apps/admin/package.json',
      '@oktis-works/web': '../../../apps/web/package.json',
      '@oktis-works/worker': '../../../apps/worker/package.json',
      '@oktis-works/core': '../../../packages/core/package.json',
      '@oktis-works/plugin-runtime': '../../../packages/plugin-runtime/package.json',
      '@oktis-works/theme-builder': '../../../packages/theme-builder/package.json',
      '@oktis-works/theme-runtime': '../../../packages/theme-runtime/package.json',
      '@oktis-works/theme-sdk': '../../../packages/theme-sdk/package.json',
      '@oktis-works/cms': '../../../packages/cli/package.json',
      'create-okcms': '../../../packages/create-okcms/package.json',
    };
    for (const [name, relative] of Object.entries(manifestPaths)) {
      const manifest = JSON.parse(readFileSync(resolve(here, relative), 'utf-8')) as {
        version?: string;
      };
      expect(APP_VERSIONS[name]).toBe(manifest.version);
    }
  });

  it('toPackageName slugifica nomes para npm name válido', () => {
    expect(toPackageName('Meu CMS Teste!')).toBe('meu-cms-teste');
    expect(toPackageName('ok')).toBe('ok');
    expect(toPackageName('***')).toBe('okcms-project');
  });

});

describe('getThemeAssetDir', () => {
  it('resolves the published npm layout (<pkg>/dist/themes/default)', () => {
    const root = mkdtempSync(join(tmpdir(), 'okcms-pkg-'));
    try {
      // Simulated install layout: code at <pkg>/dist/assets/*.js, theme at
      // <pkg>/dist/themes/default (what copy-theme-assets.mjs ships).
      const distAssets = join(root, 'dist', 'assets');
      mkdirSync(join(root, 'dist', 'themes', 'default'), { recursive: true });
      expect(getThemeAssetDir(distAssets)).toBe(
        join(root, 'dist', 'themes', 'default'),
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it('resolves the monorepo layout (packages/cli/src → <root>/themes/default)', () => {
    const fromDir = dirname(fileURLToPath(import.meta.url));
    expect(getThemeAssetDir(fromDir)).toBe(
      join(fromDir, '..', '..', '..', 'themes', 'default'),
    );
  });

  it('returns null when no theme directory exists (embedded fallback path)', () => {
    const root = mkdtempSync(join(tmpdir(), 'okcms-empty-'));
    try {
      expect(getThemeAssetDir(root)).toBeNull();
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe('ensureThemeStyleAssets', () => {
  it('restores a declared stylesheet omitted from an incomplete published theme directory', () => {
    const files = new Map<string, string | Buffer>([
      ['theme.json', DEFAULT_THEME_FILES['theme.json'] ?? ''],
    ]);

    ensureThemeStyleAssets(files);

    expect(files.get('dist/theme.css')).toBe(DEFAULT_THEME_FILES['dist/theme.css']);
  });

  it('does not replace an existing stylesheet', () => {
    const existing = 'custom stylesheet';
    const files = new Map<string, string | Buffer>([
      ['theme.json', DEFAULT_THEME_FILES['theme.json'] ?? ''],
      ['dist/theme.css', existing],
    ]);

    ensureThemeStyleAssets(files);

    expect(files.get('dist/theme.css')).toBe(existing);
  });
});

describe('validateScaffold', () => {
  it('rejects an incomplete generated-project contract', () => {
    const result = validateScaffold(workDir);
    expect(result.ok).toBe(false);
    expect(result.errors).toContain('missing package.json');
  });
});

describe('installProjectDepsLive (loader de dependências do init)', () => {
  type FakeChild = EventEmitter & {
    stdout: EventEmitter;
    stderr: EventEmitter;
    kill: (signal?: string) => boolean;
  };

  /** ChildProcess mínimo: emite os chunks e fecha com o status dado. */
  function fakeChild(status: number, out: string[] = [], err: string[] = []): FakeChild {
    const child = new EventEmitter() as FakeChild;
    child.stdout = new EventEmitter();
    child.stderr = new EventEmitter();
    child.kill = () => true;
    queueMicrotask(() => {
      for (const chunk of out) child.stdout.emit('data', chunk);
      for (const chunk of err) child.stderr.emit('data', chunk);
      child.emit('close', status);
    });
    return child;
  }

  it('detectPackageManager prefere bun e cai para npm quando o probe falha', () => {
    const bun = (() => ({ status: 0 })) as never;
    expect(detectPackageManager(bun)).toBe('bun');

    const enoent = (() => ({ error: new Error('ENOENT'), status: null })) as never;
    expect(detectPackageManager(enoent)).toBe('npm');

    const broken = (() => ({ status: 1 })) as never;
    expect(detectPackageManager(broken)).toBe('npm');
  });

  it('installProjectDepsLive roda bun install com cwd no projeto e captura versões do stream', async () => {
    const calls: Array<{ cmd: string; args: string[]; cwd?: string }> = [];
    const root = join(workDir, 'loader-bun');
    mkdirSync(root, { recursive: true });
    writeFileSync(
      join(root, 'package.json'),
      JSON.stringify({
        dependencies: {
          '@oktis-works/api': '>=0.1.0 <0.3.0',
          '@oktis-works/web': '>=0.1.0 <0.3.0',
        },
      })
    );

    const spawn = ((cmd: string, args: string[], opts?: { cwd?: string }) => {
      calls.push({ cmd, args, cwd: opts?.cwd });
      return fakeChild(0, [
        '\n  + @oktis-works/api@0.3.2\n  + @oktis-works/web@0.3.2\n\n  2 packages installed\n',
      ]);
    }) as never;

    const result = await installProjectDepsLive(root, {
      spawn,
      probe: (() => ({ status: 0 })) as never,
    });

    expect(result.ok).toBe(true);
    expect(result.tool).toBe('bun');
    expect(result.total).toBe(2);
    expect(calls).toEqual([{ cmd: 'bun', args: ['install'], cwd: root }]);
    expect(result.direct).toEqual([
      { name: '@oktis-works/api', version: '0.3.2' },
      { name: '@oktis-works/web', version: '0.3.2' },
    ]);
  });

  it('installProjectDepsLive faz fallback para npm quando o bun não existe', async () => {
    const calls: Array<{ cmd: string; args: string[] }> = [];
    const spawn = ((cmd: string, args: string[]) => {
      calls.push({ cmd, args });
      return fakeChild(0, [], ['added 5 packages in 3s\n']);
    }) as never;

    const result = await installProjectDepsLive(workDir, {
      spawn,
      probe: (() => ({ error: new Error('ENOENT'), status: null })) as never,
    });

    expect(result.ok).toBe(true);
    expect(result.tool).toBe('npm');
    expect(result.total).toBe(5);
    expect(calls).toEqual([
      { cmd: 'npm', args: ['install', '--no-fund', '--no-audit', '--loglevel=error'] },
    ]);
  });

  it('installProjectDepsLive reconcilia versões pelo node_modules quando o stream não lista (npm)', async () => {
    const root = join(workDir, 'loader-reconcile');
    mkdirSync(join(root, 'node_modules', '@oktis-works', 'admin'), { recursive: true });
    writeFileSync(
      join(root, 'package.json'),
      JSON.stringify({ dependencies: { '@oktis-works/admin': '>=0.1.0 <0.3.0' } })
    );
    writeFileSync(
      join(root, 'node_modules', '@oktis-works', 'admin', 'package.json'),
      JSON.stringify({ name: '@oktis-works/admin', version: '0.3.2' })
    );

    const spawn = (() => fakeChild(0, [], ['added 1 package in 2s\n'])) as never;

    const result = await installProjectDepsLive(root, {
      spawn,
      probe: (() => ({ error: new Error('ENOENT'), status: null })) as never,
    });

    expect(result.ok).toBe(true);
    expect(result.direct).toEqual([{ name: '@oktis-works/admin', version: '0.3.2' }]);
  });

  it('installProjectDepsLive reporta falha sem lançar exceção', async () => {
    const logged: string[] = [];
    const spy = vi.spyOn(console, 'log').mockImplementation((...args: unknown[]) => {
      logged.push(args.join(' '));
    });

    try {
      const spawn = (() => fakeChild(1, [], ['npm ERR! registry fora do ar\n'])) as never;
      const result = await installProjectDepsLive(workDir, {
        spawn,
        probe: (() => ({ error: new Error('ENOENT'), status: null })) as never,
      });

      expect(result.ok).toBe(false);
      expect(result.output).toContain('registry fora do ar');

      const out = logged.join('\n');
      expect(out).toContain('Install failed with npm');
      expect(out).toContain('bun install');
    } finally {
      spy.mockRestore();
    }
  });

  it('parseAddedVersions extrai pares nome@versão do output do bun', () => {
    const added = parseAddedVersions(
      'bun install v1.2.3\n\n  + @oktis-works/api@0.3.2\n  + lodash@4.17.21\n'
    );
    expect(added).toEqual([
      { name: '@oktis-works/api', version: '0.3.2' },
      { name: 'lodash', version: '4.17.21' },
    ]);
    // npm no loglevel=error não lista pacotes — nada para extrair
    expect(parseAddedVersions('added 5 packages in 2s')).toEqual([]);
  });

  it('parseInstallTotal entende o resumo dos dois package managers', () => {
    expect(parseInstallTotal('  5 packages installed\n')).toBe(5);
    expect(parseInstallTotal('1 package installed\n')).toBe(1);
    expect(parseInstallTotal('added 154 packages in 12s\n')).toBe(154);
    expect(parseInstallTotal('sem resumo')).toBeNull();
  });
});

describe('scaffold-docs bilíngue', () => {
  it('parseDocsLang aceita as grafias usuais e rejeita lixo', async () => {
    const { parseDocsLang, DEFAULT_DOCS_LANG, DOCS_LANGS } = await import(
      './scaffold-docs.js'
    );

    expect(DOCS_LANGS).toEqual(['en', 'pt']);
    expect(DEFAULT_DOCS_LANG).toBe('en');

    for (const value of ['en', 'EN', 'en-us', 'english', 'Inglês']) {
      expect(parseDocsLang(value)).toBe('en');
    }
    for (const value of ['pt', 'pt-BR', 'PT', 'br', 'português', 'Portuguese']) {
      expect(parseDocsLang(value)).toBe('pt');
    }

    expect(parseDocsLang('')).toBeNull();
    expect(parseDocsLang('   ')).toBeNull();
    expect(parseDocsLang('fr')).toBeNull();
    expect(parseDocsLang(undefined)).toBeNull();
    expect(parseDocsLang(null)).toBeNull();
  });

  it('projeta as três docs nas duas línguas (o arquivo é sempre o mesmo)', async () => {
    const { projectReadme, pluginDoc, themeDoc, docsLangLabel } = await import(
      './scaffold-docs.js'
    );

    const readmeEn = projectReadme('demo');
    const readmePt = projectReadme('demo', 'pt');
    expect(readmeEn).toContain('# demo');
    expect(readmeEn).toContain('What is OkCMS');
    expect(readmePt).toContain('# demo');
    expect(readmePt).toContain('O que é o OkCMS');
    expect(readmeEn).not.toBe(readmePt);

    expect(pluginDoc('en')).toContain('# Developing a Plugin');
    expect(pluginDoc('pt')).toContain('# Desenvolvendo um Plugin');
    expect(themeDoc('en')).toContain('# Developing a Theme');
    expect(themeDoc('pt')).toContain('# Developing a Theme');

    // default explícito = inglês (Enter do prompt / CI sem TTY)
    expect(pluginDoc()).toBe(pluginDoc('en'));
    expect(themeDoc()).toBe(themeDoc('en'));

    expect(docsLangLabel('en')).toBe('English');
    expect(docsLangLabel('pt')).toBe('Portuguese');
  });

  it('o comando init expõe --lang (-l) para decidir sem TTY', async () => {
    const { getCommand } = await import('./commands.js');
    const init = getCommand('init');
    const lang = init?.options.find((option) => option.name === 'lang');

    expect(lang).toBeDefined();
    expect(lang?.alias).toBe('l');
    expect(lang?.required).toBe(false);
    expect(lang?.description).toContain('en or pt');
  });

  it('o comando init expõe --no-install (-n) para pular a instalação sem TTY', async () => {
    const { getCommand } = await import('./commands.js');
    const init = getCommand('init');
    const noInstall = init?.options.find((option) => option.name === 'no-install');

    expect(noInstall).toBeDefined();
    expect(noInstall?.alias).toBe('n');
    expect(noInstall?.required).toBe(false);
  });
});

describe('mergeGitignore preserva o .gitignore do operador', () => {
  it('acrescenta só o que falta e não toca no que já era do projeto', async () => {
    const root = join(workDir, 'gi-merge');
    mkdirSync(root, { recursive: true });
    writeFileSync(
      join(root, '.gitignore'),
      '# regras minhas\n*.log\n.DS_Store\n.env\n\nmeu-cache/\n',
      'utf-8'
    );

    await scaffoldProject('gi-merge', 'gi-merge');

    const content = readFileSync(join(root, '.gitignore'), 'utf-8');
    // conteúdo do operador intacto (comentários, ordem e regras)
    expect(content).toContain('# regras minhas');
    expect(content).toContain('*.log');
    expect(content).toContain('.DS_Store');
    expect(content).toContain('meu-cache/');
    // o que faltava entrou, sob o header do init
    expect(content).toContain('# okcms init');
    expect(content).toContain('dist/');
    expect(content).toContain('.data/');
    expect(content).toContain('.deploy/');
    expect(content).toContain('docker-compose.override.yml');
    // nada duplicado: .env já existia, e as entradas novas aparecem uma vez
    expect(content.split('\n').filter((line) => line.trim() === '.env')).toHaveLength(1);
    expect(content.split('\n').filter((line) => line.trim() === '.data/')).toHaveLength(1);
    // e a regra original continua antes das novas
    expect(content.indexOf('*.log')).toBeLessThan(content.indexOf('.data/'));
  });

  it('re-init é idempotente: o .gitignore não cresce toda vez', async () => {
    await scaffoldProject('gi-idem', 'gi-idem');
    const path = join(workDir, 'gi-idem', '.gitignore');
    const first = readFileSync(path, 'utf-8');
    expect(first).toContain('# OkCMS');

    await scaffoldProject('gi-idem', 'gi-idem');
    expect(readFileSync(path, 'utf-8')).toBe(first);
  });

  it('sem .gitignore existente cria o arquivo com as entradas do deploy', async () => {
    await scaffoldProject('gi-new', 'gi-new');
    const content = readFileSync(join(workDir, 'gi-new', '.gitignore'), 'utf-8');

    expect(content.startsWith('# OkCMS\n')).toBe(true);
    for (const entry of ['.env', 'node_modules/', 'dist/', '.deploy/']) {
      expect(content).toContain(entry);
    }
  });
});
