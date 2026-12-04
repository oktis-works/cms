import { describe, expect, it } from 'vitest';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  ALL_SUPPORTED_LOCALES,
  AVAILABLE_LOCALES,
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
} from './config';

const localesDir = join(process.cwd(), 'packages/cms/src/admin/src/i18n/locales');
const files = readdirSync(localesDir)
  .filter((file) => file.endsWith('.json'))
  .map((file) => file.replace(/\.json$/, ''))
  .sort();

describe('admin locales', () => {
  it('offers exactly the locales that ship a translation file', () => {
    expect([...AVAILABLE_LOCALES].sort()).toEqual(files);
    expect([...SUPPORTED_LOCALES].sort()).toEqual(files);
  });

  it('does not register a locale file the type does not know', () => {
    for (const file of files) {
      expect(ALL_SUPPORTED_LOCALES).toContain(file);
    }
  });

  it('keeps the default locale available and has no duplicates', () => {
    expect(SUPPORTED_LOCALES).toContain(DEFAULT_LOCALE);
    expect(new Set(ALL_SUPPORTED_LOCALES).size).toBe(ALL_SUPPORTED_LOCALES.length);
  });
});
