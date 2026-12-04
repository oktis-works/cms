// @oktis-works/admin - runtime configuration for the client bundle
//
// `import.meta.env.PUBLIC_*` is inlined by Vite when the client bundle is
// built. The Admin is published as a prebuilt package, so a value that only
// exists in the operator's environment (okcms start / pm2 / Docker) never
// reaches the browser through the bundle.
//
// Astro SSR runs in Node and CAN read process.env at request time, so the
// layout exposes these values as <meta> tags and the client resolves them via
// resolveWebAppBaseUrl(). Runtime wins over the build-time value: the same
// tarball must work for every operator.

export type RuntimeConfigKey = 'PUBLIC_API_URL' | 'PUBLIC_WEB_URL';

/** Build-time value (possibly inlined/empty) with the runtime env taking precedence. */
export function readRuntimeConfig(key: RuntimeConfigKey): string {
  const buildTime = (import.meta.env as Record<string, string | undefined>)[key]?.trim() ?? '';
  if (typeof process === 'undefined') return buildTime;
  return process.env[key]?.trim() ?? buildTime;
}

export function runtimeApiUrl(): string {
  return readRuntimeConfig('PUBLIC_API_URL');
}

export function runtimeWebUrl(): string {
  return readRuntimeConfig('PUBLIC_WEB_URL');
}
