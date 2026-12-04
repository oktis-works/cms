import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { APP_PACKAGES, resolveAppRanges } from './scaffold.js';

const here = dirname(fileURLToPath(import.meta.url));
const read = (relative: string): string => readFileSync(join(here, relative), 'utf-8');

/**
 * These guards fail when a fixed defect comes back. They are cheap (source
 * assertions, no build) so CI can run them on every PR.
 */
describe('runtime guards', () => {
  it('the scaffold declares its theme toolchain', () => {
    // Since 3.0.0 the theme toolchain (builder, runtime, sdk) ships inside
    // the `@oktis-works/cms` monolith — one runtime dependency carries it.
    expect(APP_PACKAGES).toContain('@oktis-works/cms');
  });

  it('every scaffolded package gets a range anchored on its own version', async () => {
    const versions: Record<string, string> = {
      '@oktis-works/api': '1.0.13',
      '@oktis-works/admin': '1.1.3',
      '@oktis-works/web': '1.0.16',
      '@oktis-works/worker': '0.8.25',
      '@oktis-works/core': '1.0.22',
      '@oktis-works/plugin-runtime': '0.8.6',
      '@oktis-works/theme-builder': '1.0.17',
      '@oktis-works/theme-runtime': '1.0.15',
      '@oktis-works/theme-sdk': '1.0.15',
      'create-okcms': '1.0.7',
    };
    const ranges = await resolveAppRanges(async (name) => versions[name] ?? null);

    for (const name of [...APP_PACKAGES, 'create-okcms']) {
      expect(ranges[name], name).toBeTruthy();
      expect(ranges[name]).not.toBe('*');
    }
    // The wrapper is on its own 1.x line and must never inherit the product window.
    expect(ranges['create-okcms']).toBe('>=1.0.0 <2.0.0');
  });

  it('apps are not launched through bunx when a local install exists', () => {
    const start = read('start.ts');
    expect(start).not.toContain("'bunx'");
    expect(start).toContain('resolveAppCommand');
  });

  it('the pm2 template resolves the installed entry point first', () => {
    const pm2 = read('pm2.ts');
    expect(pm2).toContain('appEntry');
    expect(pm2).not.toContain("script: 'bunx'");
  });

  it('every child process receives the project anchor', () => {
    const start = read('start.ts');
    expect(start).toContain('OKCMS_PROJECT_DIR');
    expect(start).toContain('cwd: context.root');
  });

  it('the project context refuses to guess inside a scaffolded project', () => {
    const context = read('project-context.ts');
    expect(context).toContain('isScaffoldedProject');
    expect(context).toContain('okcms.config.json');
  });
});
