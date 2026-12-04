// @oktis-works/plugin-runtime - Plugin loading via node_modules layout (TASK-038)

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { PluginLoader } from './loader.js';
import type { PluginManifest } from '../../../../sdk/plugin/index.js';

describe('NPM flow integration: PluginLoader (node_modules layout)', () => {
  let pluginsDir: string;

  beforeEach(() => {
    pluginsDir = mkdtempSync(join(tmpdir(), 'bl-plugins-'));
  });

  afterEach(() => {
    rmSync(pluginsDir, { recursive: true, force: true });
  });

  function writePlugin(name: string, mainFile: string, code: string, manifest?: Partial<PluginManifest>): void {
    const dir = join(pluginsDir, name);
    mkdirSync(dir, { recursive: true });

    // node_modules convention: the loader discovers plugins via package.json
    writeFileSync(
      join(dir, 'package.json'),
      JSON.stringify({ name, version: '1.0.0', main: mainFile, ...manifest })
    );
    mkdirSync(join(dir, mainFile, '..'), { recursive: true });
    writeFileSync(join(dir, mainFile), code);
  }

  it('discovers valid plugins and ignores directories without a manifest', async () => {
    writePlugin('plugin-a', 'index.js', 'export default { start() {} };');
    writePlugin('plugin-b', 'dist/main.js', 'module.exports = { stop() {} };');
    writeFileSync(join(pluginsDir, 'sem-manifest-placeholder'), '');
    mkdirSync(join(pluginsDir, 'sem-package'));

    const loader = new PluginLoader(pluginsDir);
    const discovered = await loader.discoverPlugins();

    expect(discovered).toHaveLength(2);
    expect(discovered.map((entry) => entry.manifest.name).sort()).toEqual(['plugin-a', 'plugin-b']);
  });

  it('loads the ESM module from the declared entry point', async () => {
    writePlugin('esm-plugin', 'index.js', 'export default { hello: () => "mundo" };');

    const loader = new PluginLoader(pluginsDir);
    const discovered = await loader.discoverPlugins();
    const target = discovered.find((entry) => entry.manifest.name === 'esm-plugin')!;

    const loaded = await loader.loadPlugin(target.manifest, target.path);
    expect(loaded.loaded).toBe(true);

    const api = loaded.api as unknown as { hello(): string };
    expect(api.hello()).toBe('mundo');
  }, 15000);

  it('orders dependencies topologically (dependent after the dependency)', async () => {
    writePlugin('core-lib', 'index.js', 'export default {};', {
      dependencies: [],
    });
    writePlugin('depends-on-core', 'index.js', 'export default {};', {
      dependencies: [{ name: 'core-lib', version: '*', required: true }],
    });

    const loader = new PluginLoader(pluginsDir);
    const discovered = await loader.discoverPlugins();
    const levels = loader.resolveDependencies(discovered);
    const flat = levels.flat().map((entry) => entry.manifest.name);

    expect(flat.indexOf('core-lib')).toBeLessThan(flat.indexOf('depends-on-core'));
  });
});

// Ensures pathToFileURL is imported for use in future loaders (windows-safe)
void pathToFileURL;
