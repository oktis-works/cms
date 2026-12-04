// @oktis-works/cms - Web Module (theme rendering)
// Exports functions for the unified Hono app to render web pages via themes.

export {
  createRouter,
  renderContentPageAsync,
  toSiteSettings,
  resolveThemeAssetPath,
  contentTypeForAsset,
  enrichItemsMedia,
  buildThemeSettings,
  mergePreviewSettings,
  renderAssetTags,
  renderPluginBlocks,
} from './rendering.js';

export { buildJsonLd } from './jsonld.js';
export { buildItemUrl } from './url-helpers.js';
export { generateFeeds } from './rss.js';
export { createDatabaseThemeDataProvider, loadThemeRenderData } from './theme-data.js';
export { createThemeSdkBridge } from './theme-bridge.js';
export { resolveTenantFromHost } from './tenant-resolver.js';
export { readThemeBuild, validateStyleManifest } from '../themes/runtime/index.js';
export { okLoadSiteTimezoneConfig } from '../timezone/index.js';
export { getPluginBlocks, getPluginPatterns, getPluginAssets } from '../plugin/load.js';
export { verifyThemePreviewToken } from '../theme/preview.js';
export { getHookRegistry } from '../plugins/runtime/index.js';
export { webAuthMiddleware } from '../web-auth/index.js';
export { CMS_VERSION, checkExtensionCompatibility, normalizeLogicalValues, validateThemeManifestRender } from '../../../sdk/validation/index.js';
export { getConnection } from '../../db/index.js';
export { getConfig } from '../../config/index.js';
export { resolveExtensionDirectory } from '../extensions/project-directories.js';
export { runWithTenantTransaction } from '../index.js';
export type { ThemePluginAsset, ThemePluginBlock, ThemePluginPattern } from '../../../sdk/theme/index.js';

// SAFE_THEME_NAME_RE exportado para uso em app.ts
export const SAFE_THEME_NAME_RE = /^[A-Za-z0-9_-]+$/;