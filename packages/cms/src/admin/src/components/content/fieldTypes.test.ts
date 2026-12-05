// @oktis-works/admin - Field renderer coverage (plan §7, GF-01)

import { describe, expect, it } from 'vitest';
import {
  FIELD_RENDERER_COVERAGE,
  LAYOUT_FIELD_TYPES,
  normalizePageLinkValue,
  resolveOEmbedSrc,
} from './fieldTypes';

/** The 35 built-in types registered by the core field catalog. */
const BUILT_IN_FIELD_TYPES = [
  'text',
  'textarea',
  'number',
  'range',
  'email',
  'url',
  'password',
  'slug',
  'wysiwyg',
  'image',
  'gallery',
  'file',
  'oembed',
  'google_map',
  'date_picker',
  'date_time_picker',
  'time_picker',
  'color_picker',
  'select',
  'checkbox',
  'radio',
  'true_false',
  'link',
  'page_link',
  'post_object',
  'relationship',
  'taxonomy',
  'user',
  'group',
  'clone',
  'repeater',
  'flexible_content',
  'message',
  'accordion',
  'tab',
];

describe('FIELD_RENDERER_COVERAGE', () => {
  it('covers exactly the 35 built-in field types', () => {
    expect(Object.keys(FIELD_RENDERER_COVERAGE).sort()).toEqual([...BUILT_IN_FIELD_TYPES].sort());
    expect(new Set(Object.keys(FIELD_RENDERER_COVERAGE)).size).toBe(35);
  });

  it('renders a control for every type except layout markers and clone', () => {
    const controls = Object.entries(FIELD_RENDERER_COVERAGE)
      .filter(([, kind]) => kind === 'control')
      .map(([type]) => type);

    // 35 - 3 layout markers - clone (expanded before render)
    expect(controls).toHaveLength(31);
    expect(controls).toContain('oembed');
    expect(controls).toContain('page_link');
  });

  it('treats message, tab and accordion as layout-only', () => {
    expect([...LAYOUT_FIELD_TYPES].sort()).toEqual(['accordion', 'message', 'tab']);
  });

  it('expands clone before rendering', () => {
    expect(FIELD_RENDERER_COVERAGE['clone']).toBe('expanded');
  });
});

describe('resolveOEmbedSrc', () => {
  it('resolves allow-listed providers to their embed URL', () => {
    expect(resolveOEmbedSrc('https://www.youtube.com/watch?v=dQw4w9WgXcQ')).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'
    );
    expect(resolveOEmbedSrc('https://youtu.be/dQw4w9WgXcQ')).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'
    );
    expect(resolveOEmbedSrc('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toBe(
      'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ'
    );
    expect(resolveOEmbedSrc('https://vimeo.com/76979871')).toBe('https://player.vimeo.com/video/76979871');
    expect(resolveOEmbedSrc('https://www.dailymotion.com/video/x8abc12')).toBe(
      'https://www.dailymotion.com/embed/video/x8abc12'
    );
  });

  it('returns null for unknown hosts, unsafe protocols, empty and non-string values', () => {
    expect(resolveOEmbedSrc('https://example.com/watch?v=abc')).toBeNull();
    expect(resolveOEmbedSrc('javascript:alert(1)')).toBeNull();
    expect(resolveOEmbedSrc('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(resolveOEmbedSrc('not a url')).toBeNull();
    expect(resolveOEmbedSrc('')).toBeNull();
    expect(resolveOEmbedSrc(undefined)).toBeNull();
    expect(resolveOEmbedSrc(null)).toBeNull();
  });

  it('returns null when a provider URL has no media id', () => {
    expect(resolveOEmbedSrc('https://www.youtube.com/')).toBeNull();
    expect(resolveOEmbedSrc('https://vimeo.com/channels/staffpicks')).toBeNull();
  });
});

describe('normalizePageLinkValue', () => {
  it('keeps string ids and legacy URLs', () => {
    expect(normalizePageLinkValue(' 6f1c2a3e-1  ')).toBe('6f1c2a3e-1');
    expect(normalizePageLinkValue('/about')).toBe('/about');
  });

  it('unwraps objects and single-item arrays', () => {
    expect(normalizePageLinkValue({ id: 'abc' })).toBe('abc');
    expect(normalizePageLinkValue([{ id: 'abc' }])).toBe('abc');
    expect(normalizePageLinkValue(['abc'])).toBe('abc');
    expect(normalizePageLinkValue(42)).toBe('42');
  });

  it('returns null for empty values', () => {
    expect(normalizePageLinkValue('')).toBeNull();
    expect(normalizePageLinkValue('   ')).toBeNull();
    expect(normalizePageLinkValue(null)).toBeNull();
    expect(normalizePageLinkValue(undefined)).toBeNull();
    expect(normalizePageLinkValue({})).toBeNull();
    expect(normalizePageLinkValue([])).toBeNull();
  });
});
