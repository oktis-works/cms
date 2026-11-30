/**
 * mermaid-field - Registers the Mermaid custom field declared in manifest.json.
 *
 * The manifest registration is applied by the plugin runtime (declarative).
 * This entrypoint also registers imperatively via api.addFieldType() for
 * guaranteed registration (belt and suspenders).
 */

module.exports.register = function register(api) {
  // Imperative registration (runs when plugin is loaded via bootstrap)
  // This ensures the field type is registered even if declarative processing
  // has issues. The declarative path (manifest.fieldTypes) also runs via
  // plugin-runtime bootstrap.ts line 574.
  if (api.addFieldType) {
    api.addFieldType({
      type: 'mermaid',
      label: 'Mermaid Diagram',
      category: 'content',
      icon: 'git-merge',
      supportsConditions: true,
      isLayout: false,
      adminComponentPath: '@/plugins/mermaid-field/admin/components/MermaidField.tsx',
      adminRendererPath: '@/plugins/mermaid-field/admin/components/MermaidFieldRenderer.tsx',
      configSchema: {
        type: 'object',
        properties: {
          theme: {
            type: 'string',
            enum: ['default', 'dark', 'forest', 'neutral'],
            default: 'default',
            title: 'Diagram theme',
          },
          editable: {
            type: 'boolean',
            default: true,
            title: 'Allow editing the diagram in the content editor',
          },
          diagramCode: {
            type: 'string',
            default: 'graph TD\n  A[Início] --> B[Processo]\n  B --> C[Fim]',
            title: 'Default Mermaid code',
          },
        },
      },
      isPluginType: true,
      pluginName: 'mermaid-field',
    });
  }

  // Future hooks and routes can be added here
  // api.addRoute(...)
  // api.addHook(...)
};