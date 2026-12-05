// @oktis-works/admin - Field renderer coverage matrix (plan §7, GF-01)
//
// One entry per built-in field type registered by the core field catalog
// (`packages/cms/src/server/modules/fields/types/registry.ts`). The mapping is
// data, so a type added to the catalog without a renderer decision fails the
// unit test instead of silently falling back to a plain text input.

export type FieldRendererKind = 'control' | 'layout' | 'expanded';

/**
 * `control`  — rendered and edited by `FieldRenderer` / `FieldControl`.
 * `layout`   — structural marker (`message`, `tab`, `accordion`): no value.
 * `expanded` — resolved into sub-fields before rendering (`clone`).
 */
export const FIELD_RENDERER_COVERAGE: Record<string, FieldRendererKind> = {
  text: 'control',
  textarea: 'control',
  number: 'control',
  range: 'control',
  email: 'control',
  url: 'control',
  password: 'control',
  slug: 'control',
  wysiwyg: 'control',
  image: 'control',
  gallery: 'control',
  file: 'control',
  oembed: 'control',
  google_map: 'control',
  date_picker: 'control',
  date_time_picker: 'control',
  time_picker: 'control',
  color_picker: 'control',
  select: 'control',
  checkbox: 'control',
  radio: 'control',
  true_false: 'control',
  link: 'control',
  page_link: 'control',
  post_object: 'control',
  relationship: 'control',
  taxonomy: 'control',
  user: 'control',
  group: 'control',
  clone: 'expanded',
  repeater: 'control',
  flexible_content: 'control',
  message: 'layout',
  accordion: 'layout',
  tab: 'layout',
};

/** Types that never render an input: they only mark layout in the editor. */
export const LAYOUT_FIELD_TYPES: ReadonlySet<string> = new Set(
  Object.entries(FIELD_RENDERER_COVERAGE)
    .filter(([, kind]) => kind === 'layout')
    .map(([type]) => type)
);

interface OEmbedProvider {
  hostname: RegExp;
  build: (url: URL) => string | null;
}

const OEMBED_PROVIDERS: OEmbedProvider[] = [
  {
    hostname: /^(?:www\.|m\.)?youtube\.com$/,
    build: (url) => {
      const id = url.searchParams.get('v') ?? url.pathname.match(/^\/(?:embed|shorts)\/([\w-]+)/)?.[1] ?? null;
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    },
  },
  {
    hostname: /^youtu\.be$/,
    build: (url) => {
      const id = url.pathname.replace(/^\//, '').split('/')[0];
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    },
  },
  {
    hostname: /^(?:www\.)?vimeo\.com$/,
    build: (url) => {
      const id = url.pathname.match(/\/(\d+)/)?.[1] ?? null;
      return id ? `https://player.vimeo.com/video/${id}` : null;
    },
  },
  {
    hostname: /^(?:www\.)?dailymotion\.com$/,
    build: (url) => {
      const id = url.pathname.match(/\/video\/([a-z0-9]+)/i)?.[1] ?? null;
      return id ? `https://www.dailymotion.com/embed/video/${id}` : null;
    },
  },
];

/**
 * Turns a pasted URL into an embeddable `src`, or `null` when the provider is
 * not allow-listed. Only http(s) URLs are accepted: an unknown or unsafe URL
 * must never reach an iframe `src`.
 */
export function resolveOEmbedSrc(value: unknown): string | null {
  if (typeof value !== 'string' || value.trim() === '') return null;

  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null;

  const provider = OEMBED_PROVIDERS.find((entry) => entry.hostname.test(url.hostname));
  return provider ? provider.build(url) : null;
}

/**
 * Normalizes a `page_link` value (content id or legacy URL) to the string the
 * field stores, or `null` when the value carries no page reference.
 */
export function normalizePageLinkValue(value: unknown): string | null {
  const candidate = Array.isArray(value) ? value[0] : value;

  if (typeof candidate === 'string') {
    const trimmed = candidate.trim();
    return trimmed === '' ? null : trimmed;
  }

  if (typeof candidate === 'number' && Number.isFinite(candidate)) {
    return String(candidate);
  }

  if (candidate && typeof candidate === 'object') {
    const id = (candidate as { id?: unknown }).id;
    if (typeof id === 'string' && id.trim() !== '') return id.trim();
    if (typeof id === 'number' && Number.isFinite(id)) return String(id);
  }

  return null;
}
