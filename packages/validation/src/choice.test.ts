import { describe, expect, it } from 'vitest';
import { getValidChoiceValues, readChoices } from './choice.js';
import { validateFieldClient } from './client-validate.js';

// Regression: the core field groups (seeded by the CLI and by migration V004)
// store the status choices under the legacy `options` key, while the admin field
// builder writes the canonical `choices`. Reading only `choices` made the
// closed-set check reject `DRAFT`, so no content could be created or updated.
describe('choice config keys', () => {
  const legacyOptions = {
    options: [
      { value: 'DRAFT', label: 'Draft' },
      { value: 'PUBLISHED', label: 'Published' },
    ],
  };
  const canonicalChoices = {
    choices: [
      { value: 'DRAFT', label: 'Draft' },
      { value: 'PUBLISHED', label: 'Published' },
    ],
  };

  it('reads the canonical choices key', () => {
    expect(readChoices(canonicalChoices).map((choice) => choice.value)).toEqual([
      'DRAFT',
      'PUBLISHED',
    ]);
    expect(getValidChoiceValues(canonicalChoices).has('DRAFT')).toBe(true);
  });

  it('falls back to the legacy options key used by seeded core field groups', () => {
    expect(readChoices(legacyOptions).map((choice) => choice.value)).toEqual([
      'DRAFT',
      'PUBLISHED',
    ]);
    expect(getValidChoiceValues(legacyOptions).has('DRAFT')).toBe(true);
    expect(getValidChoiceValues(legacyOptions).has('ARCHIVED')).toBe(false);
  });

  it('returns an empty list for missing or malformed choice configs', () => {
    expect(readChoices({})).toEqual([]);
    expect(readChoices({ choices: 'nope' })).toEqual([]);
    expect(readChoices({ options: [null, 'x'] })).toEqual([]);
  });

  it('accepts a select value declared only in the legacy options key (client validation)', () => {
    const error = validateFieldClient(
      { type: 'select', label: 'Status', required: true, config: legacyOptions },
      'DRAFT'
    );
    expect(error).toBeNull();
  });

  it('still rejects a value outside the declared choices', () => {
    const error = validateFieldClient(
      { type: 'select', label: 'Status', required: true, config: legacyOptions },
      'ARCHIVED'
    );
    expect(error).toContain('Status');
  });
});
