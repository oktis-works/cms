import { describe, expect, it } from 'vitest';
import { parsePluginComponentRef, resolvePluginComponentPath } from './slots.js';

describe('resolvePluginComponentPath', () => {
  it('resolves plugin-owned component references using @/plugins alias', () => {
    expect(resolvePluginComponentPath('analytics:Stats')).toBe('@/plugins/analytics/admin/components/Stats.tsx');
    expect(resolvePluginComponentPath('@/plugins/analytics/admin/components/Stats.tsx')).toContain('/analytics/admin/components/Stats.tsx');
    expect(() => resolvePluginComponentPath('../Secrets', 'analytics')).toThrow(/Invalid plugin component/);
    expect(() => resolvePluginComponentPath('Stats', '../analytics')).toThrow(/Invalid plugin name/);
  });
});

describe('parsePluginComponentRef', () => {
  it('maps the short form to plugin + export', () => {
    expect(parsePluginComponentRef('mermaid-field:MermaidField')).toEqual({
      plugin: 'mermaid-field',
      exportName: 'MermaidField',
    });
  });

  it('maps a path form to the basename export', () => {
    expect(parsePluginComponentRef('mermaid-field:admin/components/MermaidField.tsx')).toEqual({
      plugin: 'mermaid-field',
      exportName: 'MermaidField',
    });
  });

  it('maps the @/plugins alias form', () => {
    expect(parsePluginComponentRef('@/plugins/mermaid-field/admin/components/MermaidFieldRenderer.tsx')).toEqual({
      plugin: 'mermaid-field',
      exportName: 'MermaidFieldRenderer',
    });
  });

  it('lets an explicit plugin override the id prefix', () => {
    expect(parsePluginComponentRef('Stats', 'analytics')).toEqual({
      plugin: 'analytics',
      exportName: 'Stats',
    });
  });

  it('rejects traversal and absolute references', () => {
    expect(parsePluginComponentRef('../Stats', 'analytics')).toBeNull();
    expect(parsePluginComponentRef('analytics:../../etc/passwd')).toBeNull();
    expect(parsePluginComponentRef('https://evil.test/x.js')).toBeNull();
    expect(parsePluginComponentRef('', 'analytics')).toBeNull();
  });

  it('rejects unsafe plugin names', () => {
    expect(parsePluginComponentRef('@/plugins/../x/admin/components/Y.tsx')).toBeNull();
    expect(parsePluginComponentRef('Stats', '../analytics')).toBeNull();
  });

  it('rejects ids that are not valid export names', () => {
    expect(parsePluginComponentRef('analytics:1-invalid')).toBeNull();
  });
});
