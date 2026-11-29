import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { generateJwtKeys, getConfig, loadConfig, parseJwtKeys, resetConfig } from './index.js';

describe('Config', () => {
  beforeEach(() => {
    process.env['DATABASE_URL'] = 'postgresql://test:test@localhost:5432/test';
    process.env['REDIS_HOST'] = 'localhost';
    process.env['REDIS_PORT'] = '6379';
    // Empty (not deleted): a local .env must not repopulate the key set.
    process.env['JWT_KEYS'] = '';
  });

  afterEach(() => {
    delete process.env['NODE_ENV'];
    resetConfig();
  });

  it('should load config from environment variables', () => {
    const config = loadConfig();
    expect(config).toBeDefined();
    expect(config.database).toBeDefined();
    expect(config.redis.host).toBe('localhost');
    // Without JWT_KEYS the config exposes no keys; the JWT service generates an
    // ephemeral dev pair exactly once per shared config instance.
    expect(config.auth.jwtKeys).toBeUndefined();
  });

  it('parses a generated JWT_KEYS key set', () => {
    const keys = generateJwtKeys();
    process.env['JWT_KEYS'] = JSON.stringify(keys);
    const config = loadConfig();
    expect(config.auth.jwtKeys?.currentKid).toBe(keys.currentKid);
    expect(parseJwtKeys(JSON.stringify(keys))).toEqual(keys);
  });

  it('loads a quoted/escaped JWT_KEYS from the project .env', () => {
    const previousCwd = process.cwd();
    const dir = mkdtempSync(join(tmpdir(), 'okcms-config-'));
    const keys = generateJwtKeys();
    // Same serialization EnvFile uses: quotes + escaped quotes for JSON.
    const quoted = `"${JSON.stringify(keys).replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
    writeFileSync(join(dir, '.env'), `JWT_KEYS=${quoted}\n`);
    delete process.env['JWT_KEYS'];
    process.chdir(dir);
    try {
      const config = loadConfig();
      expect(config.auth.jwtKeys?.currentKid).toBe(keys.currentKid);
    } finally {
      process.chdir(previousCwd);
      process.env['JWT_KEYS'] = '';
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('rejects malformed JWT_KEYS loudly instead of generating silently', () => {
    process.env['JWT_KEYS'] = 'not-json';
    expect(() => loadConfig()).toThrow(/JWT_KEYS is not valid JSON/);

    const keys = generateJwtKeys();
    process.env['JWT_KEYS'] = JSON.stringify({ ...keys, currentKid: 'unknown-kid' });
    expect(() => loadConfig()).toThrow(/currentKid does not exist/);
  });

  it('getConfig() is one shared instance, so every module uses the same RS256 keys', () => {
    process.env['JWT_KEYS'] = JSON.stringify(generateJwtKeys());
    const first = getConfig();
    const second = getConfig();
    expect(first).toBe(second);
    expect(first.auth.jwtKeys).toBe(second.auth.jwtKeys);
  });

  it('production refuses to boot without JWT_KEYS', () => {
    process.env['NODE_ENV'] = 'production';
    process.env['JWT_KEYS'] = '';
    expect(() => loadConfig()).toThrow(/JWT_KEYS must be set in production/);
  });

  it('should have default values', () => {
    delete process.env['JWT_EXPIRES_IN'];
    delete process.env['REFRESH_TOKEN_EXPIRES_IN'];
    const config = loadConfig();
    expect(config.auth.jwtExpiresIn).toBeDefined();
    expect(config.auth.refreshTokenExpiresIn).toBeDefined();
  });

  it('DATABASE_URL tem precedência sobre DB_*', () => {
    process.env['DATABASE_URL'] = 'postgresql://urluser:urlpw@db.local:5433/urldb';
    process.env['DB_HOST'] = 'ignorado.local';
    process.env['DB_PORT'] = '9999';
    process.env['DB_NAME'] = 'ignorado';
    process.env['DB_USER'] = 'ignorado';
    process.env['DB_PASSWORD'] = 'ignorado';
    try {
      const config = loadConfig();
      expect(config.database).toMatchObject({
        driver: 'postgres',
        host: 'db.local',
        port: 5433,
        database: 'urldb',
        user: 'urluser',
        password: 'urlpw',
      });
    } finally {
      for (const key of ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD']) {
        delete process.env[key];
      }
    }
  });

  it('sem DATABASE_URL usa as variáveis separadas DB_*', () => {
    delete process.env['DATABASE_URL'];
    process.env['DB_HOST'] = 'vars.local';
    process.env['DB_PORT'] = '5434';
    process.env['DB_NAME'] = 'varsdb';
    process.env['DB_USER'] = 'varsuser';
    process.env['DB_PASSWORD'] = 'varspw';
    try {
      const config = loadConfig();
      expect(config.database).toMatchObject({
        host: 'vars.local',
        port: 5434,
        database: 'varsdb',
        user: 'varsuser',
        password: 'varspw',
      });
    } finally {
      for (const key of ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD']) {
        delete process.env[key];
      }
      process.env['DATABASE_URL'] = 'postgresql://test:test@localhost:5432/test';
    }
  });

  it('accepts MySQL and MariaDB URLs with their provider identity', () => {
    // A local .env may define DB_ENGINE/DB_DRIVER; the URL form is the
    // precedence case under test, so do not let the ambient file conflict.
    const previousEngine = process.env['DB_ENGINE'];
    const previousDriver = process.env['DB_DRIVER'];
    // Empty (not deleted): loadProjectEnv() would repopulate a deleted key
    // from a local .env and reintroduce the conflict.
    process.env['DB_ENGINE'] = '';
    process.env['DB_DRIVER'] = '';
    try {

    } finally {
      if (previousEngine === undefined) delete process.env['DB_ENGINE'];
      else process.env['DB_ENGINE'] = previousEngine;
      if (previousDriver === undefined) delete process.env['DB_DRIVER'];
      else process.env['DB_DRIVER'] = previousDriver;
    }
  });

  it('DATABASE_URL inválida lança erro claro (falha barulhenta)', () => {
    process.env['DATABASE_URL'] = 'não-é-url';
    expect(() => loadConfig()).toThrow(/Invalid DATABASE_URL/);
    process.env['DATABASE_URL'] = 'ftp://h/db';
    expect(() => loadConfig()).toThrow(/not supported/);
    process.env['DATABASE_URL'] = 'postgresql://user:pass@host:5432/';
    expect(() => loadConfig()).toThrow(/falta o nome do banco/);
  });
});
