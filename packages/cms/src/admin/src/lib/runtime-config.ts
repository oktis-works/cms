// @oktis-works/admin - runtime configuration for the client bundle
//
// `import.meta.env.PUBLIC_*` is inlined by Vite when the client bundle is
// built. The Admin is published as a prebuilt package, so a value that only
// exists in the operator's environment (okcms start / pm2 / Docker) never
// reaches the browser through the bundle.
//
// The layout also exposes these values as <meta> tags in index.html. The
// client resolves them from the DOM as a fallback so the same tarball works
// for every operator and values are never empty.

export type RuntimeConfigKey = 'PUBLIC_API_URL' | 'PUBLIC_WEB_URL';

/** Build-time value (possibly inlined/empty) with the runtime env taking precedence. */
export function readRuntimeConfig(key: RuntimeConfigKey): string {
  const buildTime = (import.meta.env as Record<string, string | undefined>)[key]?.trim() ?? '';
  if (typeof process === 'undefined') return buildTime;
  return process.env[key]?.trim() ?? buildTime;
}

/** Fallback value read from the <meta> tag emitted by the SSR/layout. */
export function readRuntimeConfigFromDom(key: RuntimeConfigKey): string {
  if (typeof document === 'undefined') return '';
  const meta = document.querySelector<HTMLElement>(`meta[name="okcms-${key === 'PUBLIC_API_URL' ? 'api-url' : 'web-url'}"]`);
  return meta?.getAttribute('content')?.trim() ?? '';
}

export function runtimeApiUrl(): string {
  const fromEnv = readRuntimeConfig('PUBLIC_API_URL');
  if (fromEnv) return fromEnv;
  return readRuntimeConfigFromDom('PUBLIC_API_URL') || '/api';
}

export function runtimeWebUrl(): string {
  const fromEnv = readRuntimeConfig('PUBLIC_WEB_URL');
  if (fromEnv) return fromEnv;
  return readRuntimeConfigFromDom('PUBLIC_WEB_URL') || '';
}
