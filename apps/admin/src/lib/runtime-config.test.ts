import { afterEach, describe, expect, it } from 'vitest';
import { readRuntimeConfig, runtimeApiUrl, runtimeWebUrl } from './runtime-config';

const saved = {
  PUBLIC_API_URL: process.env['PUBLIC_API_URL'],
  PUBLIC_WEB_URL: process.env['PUBLIC_WEB_URL'],
};

afterEach(() => {
  for (const [key, value] of Object.entries(saved)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

describe('runtime config', () => {
  it('reads the operator environment at runtime (prebuilt Admin)', () => {
    process.env['PUBLIC_WEB_URL'] = 'https://site.example.com';
    process.env['PUBLIC_API_URL'] = 'https://api.example.com';
    expect(runtimeWebUrl()).toBe('https://site.example.com');
    expect(runtimeApiUrl()).toBe('https://api.example.com');
  });

  it('trims values and falls back when the variable is empty', () => {
    process.env['PUBLIC_WEB_URL'] = '  https://site.example.com/  ';
    expect(readRuntimeConfig('PUBLIC_WEB_URL')).toBe('https://site.example.com/');
    process.env['PUBLIC_WEB_URL'] = '   ';
    expect(readRuntimeConfig('PUBLIC_WEB_URL')).toBe('');
  });
});
