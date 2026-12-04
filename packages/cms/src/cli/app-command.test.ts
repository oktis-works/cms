import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { installedManifestPath, resolveAppCommand } from './app-command.js';

let root: string;

function install(pkg: string, manifest: Record<string, unknown>, entryFile?: string): void {
  const dir = join(root, 'node_modules', ...pkg.split('/'));
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'package.json'), JSON.stringify(manifest), 'utf-8');
  if (entryFile) {
    const target = join(dir, entryFile);
    mkdirSync(join(target, '..'), { recursive: true });
    writeFileSync(target, '#!/usr/bin/env bun\n', 'utf-8');
  }
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'okcms-app-cmd-'));
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe('resolveAppCommand', () => {
  it('runs the installed bin entry instead of bunx', () => {
    install('@oktis-works/web', { bin: { 'okcms-web': './dist/index.js' } }, 'dist/index.js');

    const resolved = resolveAppCommand(root, '@oktis-works/web');
    expect(resolved.local).toBe(true);
    expect(resolved.command).toBe('bun');
    expect(resolved.args).toEqual([join(root, 'node_modules', '@oktis-works', 'web', 'dist', 'index.js')]);
    expect(resolved.label).toContain('dist/index.js');
  });

  it('prefers an explicit entry over bin/main', () => {
    install(
      '@oktis-works/cms',
      { main: './dist/index.js' },
      'dist/index.js'
    );
    install('@oktis-works/cms', { main: './dist/index.js' }, 'dist/server/main.js');

    const resolved = resolveAppCommand(root, '@oktis-works/cms', 'bun', 'dist/server/main.js');
    expect(resolved.local).toBe(true);
    expect(resolved.args).toEqual([
      join(root, 'node_modules', '@oktis-works', 'cms', 'dist', 'server', 'main.js'),
    ]);
  });

  it('falls back to main when the preferred entry is absent', () => {
    install('@oktis-works/cms', { main: './dist/index.js' }, 'dist/index.js');

    const resolved = resolveAppCommand(root, '@oktis-works/cms', 'bun', 'dist/server/main.js');
    expect(resolved.local).toBe(true);
    expect(resolved.args).toEqual([
      join(root, 'node_modules', '@oktis-works', 'cms', 'dist', 'index.js'),
    ]);
  });

  it('accepts a string bin and falls back to main', () => {
    install('@oktis-works/api', { main: './dist/index.js' }, 'dist/index.js');
    expect(resolveAppCommand(root, '@oktis-works/api').local).toBe(true);
  });

  it('uses the injected runtime', () => {
    install('@oktis-works/worker', { bin: './dist/index.js' }, 'dist/index.js');
    expect(resolveAppCommand(root, '@oktis-works/worker', 'node').command).toBe('node');
  });

  it('falls back to bunx with a reason when the package is not installed', () => {
    const resolved = resolveAppCommand(root, '@oktis-works/admin');
    expect(resolved.local).toBe(false);
    expect(resolved.command).toBe('bunx');
    expect(resolved.args).toEqual(['@oktis-works/admin']);
    expect(resolved.reason).toContain('is not installed');
  });

  it('falls back when the declared entry is missing', () => {
    install('@oktis-works/admin', { bin: './bin/admin.js' });
    const resolved = resolveAppCommand(root, '@oktis-works/admin');
    expect(resolved.local).toBe(false);
    expect(resolved.reason).toContain('does not exist');
  });

  it('falls back when the manifest declares no entry', () => {
    install('@oktis-works/admin', { name: '@oktis-works/admin' });
    expect(resolveAppCommand(root, '@oktis-works/admin').local).toBe(false);
  });

  it('resolves scoped manifest paths', () => {
    expect(installedManifestPath('/proj', '@oktis-works/web')).toBe(
      join('/proj', 'node_modules', '@oktis-works', 'web', 'package.json')
    );
  });
});
