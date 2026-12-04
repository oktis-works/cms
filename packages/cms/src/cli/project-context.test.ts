import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  isScaffoldedProject,
  loadProjectContext,
  projectEnv,
  resolveProjectRoot,
} from './project-context.js';

let root: string;
const originalProjectDir = process.env['OKCMS_PROJECT_DIR'];
const originalUploadDir = process.env['UPLOAD_DIR'];

function writeProject(files: Record<string, unknown>): void {
  for (const [name, body] of Object.entries(files)) {
    writeFileSync(join(root, name), JSON.stringify(body, null, 2), 'utf-8');
  }
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'okcms-context-'));
  delete process.env['OKCMS_PROJECT_DIR'];
  delete process.env['UPLOAD_DIR'];
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
  if (originalProjectDir === undefined) delete process.env['OKCMS_PROJECT_DIR'];
  else process.env['OKCMS_PROJECT_DIR'] = originalProjectDir;
  if (originalUploadDir === undefined) delete process.env['UPLOAD_DIR'];
  else process.env['UPLOAD_DIR'] = originalUploadDir;
});

describe('resolveProjectRoot', () => {
  it('uses an absolute OKCMS_PROJECT_DIR', () => {
    process.env['OKCMS_PROJECT_DIR'] = root;
    expect(resolveProjectRoot({ cwd: '/' })).toBe(root);
  });

  it('resolves a relative OKCMS_PROJECT_DIR against the cwd', () => {
    process.env['OKCMS_PROJECT_DIR'] = 'projeto';
    expect(resolveProjectRoot({ cwd: root })).toBe(join(root, 'projeto'));
  });

  it('prefers the explicit option over the environment', () => {
    process.env['OKCMS_PROJECT_DIR'] = '/wrong';
    expect(resolveProjectRoot({ cwd: '/', root })).toBe(root);
  });

  it('falls back to the cwd', () => {
    expect(resolveProjectRoot({ cwd: root })).toBe(root);
  });
});

describe('loadProjectContext', () => {
  it('throws for a scaffolded project without okcms.config.json', () => {
    writeProject({ 'package.json': { dependencies: { '@oktis-works/core': '^1.0.0' } } });
    expect(() => loadProjectContext({ cwd: root, log: () => {} })).toThrow(/okcms\.config\.json/);
  });

  it('resolves directories against the project root', () => {
    writeProject({
      'package.json': { dependencies: { '@oktis-works/core': '^1.0.0' } },
      'okcms.config.json': {
        name: 'loja',
        themesDir: 'themes',
        pluginsDir: 'plugins',
        storage: { driver: 'local', localPath: '.data/storage' },
        ports: { api: 4000, admin: 4011, web: 4001 },
      },
    });

    const context = loadProjectContext({ cwd: root, log: () => {} });
    expect(context.root).toBe(root);
    expect(context.name).toBe('loja');
    expect(context.themesDir).toBe(join(root, 'themes'));
    expect(context.pluginsDir).toBe(join(root, 'plugins'));
    expect(context.uploadDir).toBe(join(root, '.data', 'storage'));
    expect(context.ports).toEqual({ api: 4000, admin: 4011, web: 4001 });
  });

  it('honours an absolute themes directory', () => {
    const themes = join(root, 'temas');
    mkdirSync(themes);
    writeProject({
      'package.json': { dependencies: { '@oktis-works/core': '^1.0.0' } },
      'okcms.config.json': { name: 'x', themesDir: themes },
    });
    expect(loadProjectContext({ cwd: root, log: () => {} }).themesDir).toBe(themes);
  });

  it('uses documented defaults for a directory that is not a project, and warns', () => {
    const warnings: string[] = [];
    const context = loadProjectContext({ cwd: root, log: (message) => warnings.push(message) });
    expect(context.themesDir).toBe(join(root, 'themes'));
    expect(context.uploadDir).toBe(join(root, '.data', 'storage'));
    expect(warnings.join('\n')).toContain('using defaults');
  });

  it('rejects an invalid config file', () => {
    writeFileSync(join(root, 'okcms.config.json'), '{ not json', 'utf-8');
    expect(() => loadProjectContext({ cwd: root, log: () => {} })).toThrow(/Invalid config/);
  });
});

describe('projectEnv', () => {
  it('carries the project anchor and extension directories', () => {
    writeProject({
      'package.json': { dependencies: { '@oktis-works/core': '^1.0.0' } },
      'okcms.config.json': { name: 'site' },
    });
    const context = loadProjectContext({ cwd: root, log: () => {} });
    const env = projectEnv(context, { PORT: '3000', EMPTY: '' });

    expect(env['OKCMS_PROJECT_DIR']).toBe(root);
    expect(env['OKCMS_THEMES_DIR']).toBe(join(root, 'themes'));
    expect(env['OKCMS_PLUGINS_DIR']).toBe(join(root, 'plugins'));
    expect(env['UPLOAD_DIR']).toBe(join(root, '.data', 'storage'));
    expect(env['PORT']).toBe('3000');
    expect(env['EMPTY']).toBeUndefined();
  });

  it('respects an explicit UPLOAD_DIR', () => {
    writeProject({ 'package.json': {}, 'okcms.config.json': { name: 'site' } });
    process.env['UPLOAD_DIR'] = join(root, 'media');
    const context = loadProjectContext({ cwd: root, log: () => {} });
    expect(context.uploadDir).toBe(join(root, 'media'));
  });
});

describe('isScaffoldedProject', () => {
  it('detects the CLI wrapper', () => {
    writeProject({ 'package.json': { devDependencies: { 'create-okcms': '^1.0.7' } } });
    expect(isScaffoldedProject(root)).toBe(true);
  });

  it('is false for Node packages without OkCMS dependencies', () => {
    writeProject({ 'package.json': { dependencies: { hono: '^4' } } });
    expect(isScaffoldedProject(root)).toBe(false);
  });

  it('is false when there is no package.json', () => {
    expect(isScaffoldedProject(root)).toBe(false);
  });
});
