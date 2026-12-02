import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import {
  adminComponentsDir,
  buildAdminEntrySource,
  collectAdminComponents,
  externalizedSpecifiers,
  isSafePluginName,
} from './plugin-build.js';

let pluginDir: string;

beforeEach(() => {
  pluginDir = mkdtempSync(join(tmpdir(), 'okcms-plugin-'));
  mkdirSync(adminComponentsDir(pluginDir), { recursive: true });
});

afterEach(() => {
  rmSync(pluginDir, { recursive: true, force: true });
});

describe('isSafePluginName', () => {
  it('accepts directory-safe names', () => {
    expect(isSafePluginName('mermaid-field')).toBe(true);
    expect(isSafePluginName('seo_2')).toBe(true);
  });

  it('rejects traversal and empty names', () => {
    expect(isSafePluginName('../evil')).toBe(false);
    expect(isSafePluginName('a/b')).toBe(false);
    expect(isSafePluginName('')).toBe(false);
  });
});

describe('collectAdminComponents', () => {
  it('lists components by basename', () => {
    writeFileSync(join(adminComponentsDir(pluginDir), 'MermaidField.tsx'), 'export default 1;');
    writeFileSync(join(adminComponentsDir(pluginDir), 'MermaidFieldRenderer.tsx'), 'export default 1;');

    expect(collectAdminComponents(pluginDir)).toEqual([
      { name: 'MermaidField', file: './admin/components/MermaidField.tsx' },
      { name: 'MermaidFieldRenderer', file: './admin/components/MermaidFieldRenderer.tsx' },
    ]);
  });

  it('ignores files that cannot be an export name', () => {
    writeFileSync(join(adminComponentsDir(pluginDir), 'index.d.ts'), 'export {};');
    writeFileSync(join(adminComponentsDir(pluginDir), 'with space.tsx'), 'export default 1;');
    expect(collectAdminComponents(pluginDir)).toEqual([]);
  });

  it('returns nothing when the plugin has no admin components', () => {
    rmSync(adminComponentsDir(pluginDir), { recursive: true, force: true });
    expect(collectAdminComponents(pluginDir)).toEqual([]);
  });
});

describe('externalizedSpecifiers', () => {
  it('finds bare imports left in a bundled module', () => {
    expect(externalizedSpecifiers('import"mermaid";console.log(1)')).toEqual(['mermaid']);
    expect(externalizedSpecifiers('export{a}from"@scope/pkg"')).toEqual(['@scope/pkg']);
  });

  it('ignores relative imports', () => {
    expect(externalizedSpecifiers('import"./chunk.js";export{a}from"./b.js"')).toEqual([]);
  });

  it('ignores minified text that looks like an import', () => {
    expect(externalizedSpecifiers('x="from","y";import"${a}"')).toEqual([]);
  });
});

describe('buildAdminEntrySource', () => {
  it('re-exports every component by name', () => {
    const source = buildAdminEntrySource([
      { name: 'A', file: './admin/components/A.tsx' },
      { name: 'B', file: './admin/components/B.tsx' },
    ]);
    expect(source).toContain("export { default as A } from './admin/components/A.tsx';");
    expect(source).toContain("export { default as B } from './admin/components/B.tsx';");
    expect(source).toContain('GENERATED');
  });
});
