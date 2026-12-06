/**
 * mermaid-field - Registers the Mermaid custom field declared in manifest.json.
 *
 * The field type is declared once, in `manifest.json#fieldTypes`; the plugin
 * runtime registers it during bootstrap. Registering it again here made the two
 * declarations drift apart (the imperative copy still said `category: "content"`,
 * which the field registry silently dropped) and threw a duplicate-type error
 * when both paths ran.
 */

module.exports.register = function register(api) {
  // Future hooks and routes can be added here
  // api.addRoute(...)
  // api.addHook(...)
};
