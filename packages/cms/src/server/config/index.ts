// @oktis-works/config - Configuration Management

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as crypto from 'node:crypto';

export type DatabaseDriver = 'postgres';

export interface DatabaseTlsConfig {
  enabled: boolean;
  ca?: string;
  rejectUnauthorized?: boolean;
}

export interface DatabaseConfig {
  driver: DatabaseDriver;
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  ssl?: boolean;
  tls?: DatabaseTlsConfig;
  maxConnections?: number;
  /** Tentativas de reconexão no bootstrap (core-bootstrap-002). */
  retries?: number;
  /** Replica opcional para leitura (primary+read-replica). Se undefined, usa primary. */
  replica?: {
    host: string;
    port: number;
    enabled: boolean;
  };
}

export interface RedisConfig {
  host: string;
  port: number;
  password?: string;
  db?: number;
  /** cluster opcional — se true, usa Cluster; se false/undefined, single. Se host=disabled, fallback memória. */
  cluster?: boolean;
  enabled?: boolean;
}

export interface AuthConfig {
  jwtExpiresIn: string;
  refreshTokenExpiresIn: string;
  bcryptRounds: number;
  /** JWT key rotation (RS256) */
  jwtKeys?: {
    /** Current key ID (kid) */
    currentKid: string;
    /** Key store: kid -> { privateKey: string, publicKey: string, createdAt: number } */
    keys: Record<string, { privateKey: string; publicKey: string; createdAt: number }>;
    /** Rotation interval in days (default 90) */
    rotationDays?: number;
    /** Grace period for old keys in days (default 30) */
    gracePeriodDays?: number;
  };
  /** Cookie options for auth tokens */
  cookie: {
    /** SameSite policy: 'strict' | 'lax' | 'none' (none requires Secure=true) */
    sameSite: 'strict' | 'lax' | 'none';
    /** Secure flag (auto in production if undefined) */
    secure?: boolean;
    /** Shared domain between admin and API (e.g., .example.com). */
    domain?: string;
    /** Access token cookie max-age in seconds (default 15min) */
    accessTokenMaxAge?: number;
    /** Refresh token cookie max-age in seconds (default 30d) */
    refreshTokenMaxAge?: number;
  };
  /** CSRF protection (double-submit cookie) */
  csrf: {
    enabled: boolean;
    /** Header name for CSRF token */
    headerName: string;
    /** Cookie name for CSRF token */
    cookieName: string;
  };
}

export type JwtKeySet = NonNullable<AuthConfig['jwtKeys']>;

export interface StorageConfig {
  provider: 'local' | 's3' | 'minio';
  bucket: string;
  region?: string;
  endpoint?: string;
  accessKey?: string;
  secretKey?: string;
}

/**
 * Defaults canônicos do rate limiting — FONTE ÚNICA para a API (`parseRateLimitSettings`),
 * o wizard da CLI (`env-schema`) e o `.env.example`. Mudar um default aqui muda os três;
 * o teste de catálogo da CLI (`config-wizard.test.ts`) trava esse vínculo.
 */
export const RATE_LIMIT_DEFAULTS = {
  /** Janela do bucket anônimo (por IP real do cliente). */
  windowSeconds: 60,
  /** Bucket anônimo: crawlers, clientes API sem sessão, visitantes do site público. */
  max: 300,
  /**
   * Bucket autenticado (por user id da sessão). Maior que o anônimo porque o
   * admin gasta ~5 requisições por navegação e não pode competir com tráfego
   * anônimo — foi exatamente o que produzia 429 + "logout" falso no admin.
   */
  authMax: 1200,
  /** Tentativas de POST /auth/login por e-mail na janela de login. */
  loginMax: 10,
  /** Tentativas de POST /auth/login por IP (protege a cauda de e-mails rotativos). */
  loginMaxPerIp: 100,
  /** Janela do limiter de credenciais (brute force é lento, não por segundo). */
  loginWindowSeconds: 300,
} as const;

export interface RateLimitSettings {
  windowMs: number;
  max: number;
  authMax: number;
  loginMax: number;
  loginMaxPerIp: number;
  loginWindowMs: number;
}

/**
 * Lê as variáveis de rate limiting com fallbacks explícitos.
 *
 * `RATE_LIMIT_WINDOW_SECONDS` é o nome canônico. `RATE_LIMIT_WINDOW_MS` é
 * aceito por compatibilidade com `.env` antigos gerados pela CLI (era o nome
 * gravado no wizard antes da correção) e é convertido para segundos.
 */
export function parseRateLimitSettings(
  env: Record<string, string | undefined> = process.env
): RateLimitSettings {
  const positive = (raw: string | undefined, fallback: number): number => {
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? Math.floor(value) : fallback;
  };

  const windowSeconds = env['RATE_LIMIT_WINDOW_SECONDS'] !== undefined
    ? positive(env['RATE_LIMIT_WINDOW_SECONDS'], RATE_LIMIT_DEFAULTS.windowSeconds)
    : env['RATE_LIMIT_WINDOW_MS'] !== undefined
      ? positive(env['RATE_LIMIT_WINDOW_MS'], RATE_LIMIT_DEFAULTS.windowSeconds * 1000) / 1000
      : RATE_LIMIT_DEFAULTS.windowSeconds;

  return {
    windowMs: Math.max(1, Math.floor(windowSeconds)) * 1000,
    max: positive(env['RATE_LIMIT_MAX'], RATE_LIMIT_DEFAULTS.max),
    authMax: positive(env['RATE_LIMIT_AUTH_MAX'], RATE_LIMIT_DEFAULTS.authMax),
    loginMax: positive(env['RATE_LIMIT_LOGIN_MAX'], RATE_LIMIT_DEFAULTS.loginMax),
    loginMaxPerIp: positive(env['RATE_LIMIT_LOGIN_MAX_PER_IP'], RATE_LIMIT_DEFAULTS.loginMaxPerIp),
    loginWindowMs:
      positive(env['RATE_LIMIT_LOGIN_WINDOW_SECONDS'], RATE_LIMIT_DEFAULTS.loginWindowSeconds) * 1000,
  };
}

export interface AppConfig {
  nodeEnv: 'development' | 'production' | 'test';
  port: number;
  host: string;
  corsOrigins: string[];
  rateLimit: RateLimitSettings;
}

export interface WorkerConfig {
  mode: 'docker' | 'pm2' | 'k8s';
  count: number;
  concurrency: number;
  retryAttempts: number;
  retryDelay: number;
}

export interface CacheConfig {
  ttl: number;
  prefix: string;
}

export interface PluginsConfig {
  /**
   * Allowlist de permissões concedidas a plugins (catálogo de permissões).
   * Default: catálogo completo; a configuração só restringe.
   */
  allowedPermissions: string[];
  /** Timeout de callbacks de hook em ms (0 = sem timeout). */
  hookTimeoutMs: number;
  /** TTL (ms) do cache de plugins carregados por tenant. */
  tenantLoadTtlMs: number;
  /** Máximo de tenants com plugins carregados em memória (LRU). */
  maxLoadedTenants: number;
}

export interface Config {
  app: AppConfig;
  database: DatabaseConfig;
  redis: RedisConfig;
  auth: AuthConfig;
  storage: StorageConfig;
  worker: WorkerConfig;
  cache: CacheConfig;
  plugins: PluginsConfig;
}

function getEnv(key: string, defaultValue?: string): string {
  const value = process.env[key] ?? defaultValue;
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

/**
 * Carrega o .env do projeto quando a aplicação é iniciada diretamente
 * (`bun run dev`, `bunx @oktis-works/api`, etc.). Variáveis já presentes no
 * ambiente sempre vencem; assim, secrets injetados pelo shell/CI não são
 * substituídos pelo arquivo local.
 */
function loadProjectEnv(): void {
  // `OKCMS_PROJECT_DIR` is the anchor when the process does not run from the
  // project root (spawned apps, scripts, CI). Falls back to the cwd.
  const path = join(process.env['OKCMS_PROJECT_DIR'] ?? process.cwd(), '.env');
  if (!existsSync(path)) return;

  const text = readFileSync(path, 'utf8');
  for (const line of text.split(/\r?\n/)) {
    const match = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
    if (!match) continue;

    const key = match[1];
    if (!key) continue;
    let value = match[2] ?? '';
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      const quote = value[0];
      value = value.slice(1, -1);
      // Double-quoted dotenv values escape quotes/backslashes (JWT_KEYS is a
      // JSON object, so the wizard writes it as \"...\"). Single quotes are
      // literal, like dotenv.
      if (quote === '"') {
        value = value
          .replace(/\\n/g, '\n')
          .replace(/\\r/g, '\r')
          .replace(/\\"/g, '"')
          .replace(/\\\\/g, '\\');
      }
    } else {
      value = value.replace(/\s+#.*$/, '');
    }

    if (process.env[key] === undefined) process.env[key] = value;
  }
}

function getEnvInt(key: string, defaultValue: number): number {
  const value = process.env[key];
  return value ? parseInt(value, 10) : defaultValue;
}

function getEnvBool(key: string, defaultValue: boolean): boolean {
  const value = process.env[key];
  if (value === undefined) return defaultValue;
  return value === 'true' || value === '1';
}

function getEnvSameSite(key: string, defaultValue: 'strict' | 'lax' | 'none'): 'strict' | 'lax' | 'none' {
  const value = process.env[key];
  if (!value) return defaultValue;
  const normalized = value.toLowerCase();
  if (['strict', 'lax', 'none'].includes(normalized)) return normalized as 'strict' | 'lax' | 'none';
  throw new Error(`Invalid AUTH_COOKIE_SAMESITE: "${value}" — must be 'strict', 'lax', or 'none'`);
}

export interface ParsedDatabaseUrl {
  driver: DatabaseDriver;
  host: string;
  port: number;
  database: string;
  user: string;
  password: string;
  ssl?: boolean;
  tls?: DatabaseTlsConfig;
}

/**
 * Parses DATABASE_URL for PostgreSQL. Credentials are decoded
 * exactly once and TLS query parameters are preserved for the driver adapter.
 */
export function parseDatabaseUrl(url: string): ParsedDatabaseUrl {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`Invalid DATABASE_URL: not a valid URL — ${url}`);
  }
  const protocol = parsed.protocol.replace(/:$/, '');
  if (protocol !== 'postgres' && protocol !== 'postgresql') {
    throw new Error(
      `DATABASE_URL protocol "${protocol}" is not supported (use postgres:// or postgresql://)`
    );
  }
  const driver: DatabaseDriver = 'postgres';
  const database = decodeURIComponent(parsed.pathname.replace(/^\//, ''));
  if (!database) {
    throw new Error(`DATABASE_URL inválida: falta o nome do banco (ex.: postgres://user:pass@host:5432/okcms)`);
  }
  const sslmode = parsed.searchParams.get('sslmode');
  return {
    driver,
    host: parsed.hostname || 'localhost',
    port: parsed.port ? Number(parsed.port) : 5432,
    database,
    user: decodeURIComponent(parsed.username) || 'postgres',
    password: decodeURIComponent(parsed.password),
    ssl: sslmode === 'require' || sslmode === 'verify-ca' || sslmode === 'verify-full' ? true : undefined,
    tls: parsed.searchParams.has('ssl-ca')
      ? {
          enabled: true,
          ca: decodeURIComponent(parsed.searchParams.get('ssl-ca') ?? ''),
          rejectUnauthorized: parsed.searchParams.get('ssl-verify') !== 'false',
        }
      : undefined,
  };
}

/**
 * Conexão com o banco — o usuário escolhe UM formato no ambiente:
 *   a) DATABASE_URL=postgresql://user:pass@host:5432/db  (tem precedência);
 *   b) variáveis separadas DB_HOST/DB_PORT/DB_NAME/DB_USER/DB_PASSWORD.
 */
function loadDatabaseConfig(): DatabaseConfig {
  const rawUrl = process.env['DATABASE_URL']?.trim();
  const fromUrl = rawUrl ? parseDatabaseUrl(rawUrl) : undefined;
  const explicitEngine = process.env['DB_ENGINE']?.trim().toLowerCase();
  const explicitDriver = process.env['DB_DRIVER']?.trim().toLowerCase();
  const configuredDriver = explicitEngine ?? explicitDriver;
  if (configuredDriver && configuredDriver !== 'postgres') {
    throw new Error(`Unsupported database provider "${configuredDriver}". Use postgres.`);
  }
  if (explicitEngine && explicitDriver && explicitEngine !== explicitDriver) {
    throw new Error('DB_ENGINE and DB_DRIVER must name the same database provider.');
  }
  if (fromUrl && configuredDriver && fromUrl.driver !== configuredDriver) {
    throw new Error('DATABASE_URL protocol conflicts with DB_ENGINE/DB_DRIVER.');
  }
  const driver: DatabaseConfig['driver'] = fromUrl?.driver ?? (configuredDriver as DatabaseConfig['driver'] | undefined) ?? 'postgres';
  return {
    driver,
    host: fromUrl?.host ?? getEnv('DB_HOST', 'localhost'),
    port: fromUrl?.port ?? getEnvInt('DB_PORT', 5432),
    database: fromUrl?.database ?? getEnv('DB_NAME', 'okcms'),
    user: fromUrl?.user ?? getEnv('DB_USER', 'postgres'),
    password: fromUrl?.password ?? getEnv('DB_PASSWORD', 'postgres'),
    ssl: fromUrl?.ssl ?? getEnvBool('DB_SSL', false),
    tls: fromUrl?.tls ?? {
      enabled: getEnvBool('DB_SSL', false),
      ca: process.env['DB_SSL_CA'],
      rejectUnauthorized: getEnvBool('DB_SSL_REJECT_UNAUTHORIZED', true),
    },
    maxConnections: getEnvInt('DB_MAX_CONNECTIONS', 20),
    replica: process.env['DB_REPLICA_HOST']
      ? { host: getEnv('DB_REPLICA_HOST', ''), port: getEnvInt('DB_REPLICA_PORT', 5433), enabled: true }
      : undefined,
  };
}

export function validateProductionConfig(config: Config): void {
  if (config.app.nodeEnv === 'production') {
    if (!process.env['JWT_KEYS']?.trim()) {
      throw new Error(
        'JWT_KEYS must be set in production (RS256 signing keys). ' +
        'Generate a key set with `okcms config` (guided flow) and keep it stable across deploys.'
      );
    }
    if (config.auth.cookie.secure !== true) {
      throw new Error('AUTH_COOKIE_SECURE must be true in production');
    }
    if (config.auth.cookie.sameSite === 'none' && config.auth.cookie.secure !== true) {
      throw new Error('AUTH_COOKIE_SAMESITE=none requires AUTH_COOKIE_SECURE=true');
    }
    const dbUrl = process.env['DATABASE_URL'] ?? '';
    if (dbUrl && !dbUrl.includes('sslmode=require') && !dbUrl.includes('sslmode=verify-ca') && !dbUrl.includes('sslmode=verify-full') && !dbUrl.includes('ssl=true')) {
      throw new Error('DATABASE_URL must use SSL in production (sslmode=require or ssl=true)');
    }
  }
}

function generateKeyId(): string {
  return crypto.randomUUID().replace(/-/g, '').slice(0, 16);
}

/**
 * Cache of raw JWT_KEYS strings already proven usable. Avoids re-deriving RSA
 * keys on every API boot / doctor / deploy call.
 */
const usableJwtKeysCache = new Map<string, JwtKeySet>();

/**
 * Cryptographically proves a single key entry is a usable RS256 pair:
 * decodes base64url DER, builds the private/public keys via node:crypto,
 * asserts RSA with modulusLength >= 2048, and sign/verifies a probe so the
 * private and public keys are proven to match. Throws a descriptive error
 * naming the kid on any failure.
 */
function assertUsableKeyEntry(kid: string, key: { privateKey: string; publicKey: string }): void {
  let privDer: Buffer;
  let pubDer: Buffer;
  try {
    privDer = Buffer.from(key.privateKey, 'base64url');
  } catch {
    throw new Error(`JWT_KEYS.keys.${kid}.privateKey is not valid base64url`);
  }
  try {
    pubDer = Buffer.from(key.publicKey, 'base64url');
  } catch {
    throw new Error(`JWT_KEYS.keys.${kid}.publicKey is not valid base64url`);
  }

  let privateKey: crypto.KeyObject;
  let publicKey: crypto.KeyObject;
  try {
    privateKey = crypto.createPrivateKey({ key: privDer, format: 'der', type: 'pkcs8' });
  } catch (error) {
    throw new Error(`JWT_KEYS.keys.${kid}.privateKey is not a usable PKCS#8 key: ${error instanceof Error ? error.message : String(error)}`);
  }
  try {
    publicKey = crypto.createPublicKey({ key: pubDer, format: 'der', type: 'spki' });
  } catch (error) {
    throw new Error(`JWT_KEYS.keys.${kid}.publicKey is not a usable SPKI key: ${error instanceof Error ? error.message : String(error)}`);
  }

  if (privateKey.asymmetricKeyType !== 'rsa' || publicKey.asymmetricKeyType !== 'rsa') {
    throw new Error(`JWT_KEYS.keys.${kid} is not an RSA key set (type=${privateKey.asymmetricKeyType})`);
  }
  const modulusLength = privateKey.asymmetricKeyDetails?.modulusLength ?? publicKey.asymmetricKeyDetails?.modulusLength;
  if (!modulusLength || modulusLength < 2048) {
    throw new Error(`JWT_KEYS.keys.${kid} RSA modulus is ${modulusLength ?? 'unknown'} bits; >= 2048 required`);
  }

  // Prove the private and public keys are a matching pair.
  const probe = Buffer.from('okcms-jwt-keys-probe', 'utf8');
  let signature: Buffer;
  try {
    signature = crypto.sign('sha256', probe, privateKey);
  } catch (error) {
    throw new Error(`JWT_KEYS.keys.${kid}.privateKey cannot sign: ${error instanceof Error ? error.message : String(error)}`);
  }
  let verified = false;
  try {
    verified = crypto.verify('sha256', probe, publicKey, signature);
  } catch {
    verified = false;
  }
  if (!verified) {
    throw new Error(`JWT_KEYS.keys.${kid} private/public key pair does not match`);
  }
}

/**
 * Parses and validates a JWT_KEYS payload. Throws a descriptive error when the
 * value is not a usable RS256 key set, so a malformed env fails fast instead of
 * silently generating unusable keys.
 */
export function parseJwtKeys(raw: string): JwtKeySet {
  // Return the cached result when the exact same raw string was already proven.
  if (usableJwtKeysCache.has(raw)) {
    return usableJwtKeysCache.get(raw)!;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error('JWT_KEYS is not valid JSON');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('JWT_KEYS must be a JSON object');
  }
  const candidate = parsed as Partial<JwtKeySet>;
  if (typeof candidate.currentKid !== 'string' || !candidate.currentKid.trim()) {
    throw new Error('JWT_KEYS.currentKid must be a non-empty string');
  }
  if (!candidate.keys || typeof candidate.keys !== 'object' || Array.isArray(candidate.keys)) {
    throw new Error('JWT_KEYS.keys must be an object keyed by kid');
  }
  const entries = Object.entries(candidate.keys);
  if (entries.length === 0) {
    throw new Error('JWT_KEYS.keys must contain at least one key');
  }
  for (const [kid, key] of entries) {
    if (!key || typeof key !== 'object') {
      throw new Error(`JWT_KEYS.keys.${kid} must be an object`);
    }
    if (typeof key.privateKey !== 'string' || !key.privateKey) {
      throw new Error(`JWT_KEYS.keys.${kid}.privateKey must be a base64url PKCS#8 key`);
    }
    if (typeof key.publicKey !== 'string' || !key.publicKey) {
      throw new Error(`JWT_KEYS.keys.${kid}.publicKey must be a base64url SPKI key`);
    }
    if (typeof key.createdAt !== 'number' || !Number.isFinite(key.createdAt)) {
      throw new Error(`JWT_KEYS.keys.${kid}.createdAt must be a timestamp`);
    }
    // Cryptographic proof: the key must be a usable RS256 pair.
    assertUsableKeyEntry(kid, key as { privateKey: string; publicKey: string });
  }
  if (!candidate.keys[candidate.currentKid]) {
    throw new Error('JWT_KEYS.currentKid does not exist in JWT_KEYS.keys');
  }
  if (candidate.rotationDays !== undefined && typeof candidate.rotationDays !== 'number') {
    throw new Error('JWT_KEYS.rotationDays must be a number');
  }
  if (candidate.gracePeriodDays !== undefined && typeof candidate.gracePeriodDays !== 'number') {
    throw new Error('JWT_KEYS.gracePeriodDays must be a number');
  }
  const result: JwtKeySet = {
    currentKid: candidate.currentKid,
    keys: candidate.keys,
    rotationDays: candidate.rotationDays,
    gracePeriodDays: candidate.gracePeriodDays,
  };
  usableJwtKeysCache.set(raw, result);
  return result;
}

/** True when the value parses as a usable RS256 key set. */
export function isJwtKeysConfigured(value: string | undefined): boolean {
  const trimmed = value?.trim();
  if (!trimmed) return false;
  try {
    parseJwtKeys(trimmed);
    return true;
  } catch {
    return false;
  }
}

function loadJwtKeys(): AuthConfig['jwtKeys'] {
  const stored = process.env['JWT_KEYS']?.trim();
  // No JWT_KEYS: the JWT service generates an ephemeral dev-only pair once per
  // process. Production refuses to boot without it (validateProductionConfig).
  if (!stored) return undefined;
  return parseJwtKeys(stored);
}

export function generateJwtKeys(): JwtKeySet {
  const { privateKey, publicKey } = generateRsaKeyPairSync();
  const kid = generateKeyId();
  return {
    currentKid: kid,
    keys: {
      [kid]: { privateKey, publicKey, createdAt: Date.now() },
    },
    rotationDays: 90,
    gracePeriodDays: 30,
  };
}

function generateRsaKeyPairSync(): { privateKey: string; publicKey: string } {
  // Generate real RSA key pair for development when JWT_KEYS is not set.
  // Private key is PKCS#8 DER, public key is SPKI DER — both base64url-encoded
  // so they can be imported by crypto.subtle.importKey('pkcs8'/'spki').
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'der' },
    privateKeyEncoding: { type: 'pkcs8', format: 'der' },
  });
  return {
    privateKey: Buffer.from(privateKey as Buffer).toString('base64url'),
    publicKey: Buffer.from(publicKey as Buffer).toString('base64url'),
  };
}

export function loadConfig(): Config {
  loadProjectEnv();
  const config = {
    app: {
      nodeEnv: (process.env['NODE_ENV'] as AppConfig['nodeEnv']) ?? 'development',
      port: getEnvInt('PORT', 3000),
      host: getEnv('HOST', '0.0.0.0'),
      corsOrigins: getEnv('CORS_ORIGINS', 'http://localhost:3011,http://127.0.0.1:3011').split(','),
      // loadProjectEnv() já carregou o .env do projeto — parser lê process.env.
      rateLimit: parseRateLimitSettings(),
    },
    database: loadDatabaseConfig(),
    redis: {
      host: getEnv('REDIS_HOST', 'localhost'),
      port: getEnvInt('REDIS_PORT', 6379),
      password: process.env['REDIS_PASSWORD'],
      db: getEnvInt('REDIS_DB', 0),
      cluster: getEnvBool('REDIS_CLUSTER', false),
      enabled: getEnv('REDIS_HOST', 'localhost') !== 'disabled',
    },
    auth: {
      jwtExpiresIn: getEnv('JWT_EXPIRES_IN', '15m'),
      refreshTokenExpiresIn: getEnv('REFRESH_TOKEN_EXPIRES_IN', '7d'),
      bcryptRounds: getEnvInt('BCRYPT_ROUNDS', 12),
      cookie: {
        sameSite: getEnvSameSite('AUTH_COOKIE_SAMESITE', 'lax'),
        secure: process.env['AUTH_COOKIE_SECURE'] === undefined
          ? (process.env['NODE_ENV'] === 'production')
          : getEnvBool('AUTH_COOKIE_SECURE', false),
        domain: process.env['AUTH_COOKIE_DOMAIN'] || undefined,
        accessTokenMaxAge: getEnvInt('AUTH_COOKIE_ACCESS_MAXAGE', 60 * 15),
        refreshTokenMaxAge: getEnvInt('AUTH_COOKIE_REFRESH_MAXAGE', 60 * 60 * 24 * 30),
      },
      csrf: {
        enabled: getEnvBool('AUTH_CSRF_ENABLED', true),
        headerName: getEnv('AUTH_CSRF_HEADER', 'x-csrf-token'),
        cookieName: getEnv('AUTH_CSRF_COOKIE', 'csrf_token'),
      },
      jwtKeys: loadJwtKeys(),
    },
    storage: {
      provider: (process.env['STORAGE_PROVIDER'] as StorageConfig['provider']) ?? 'local',
      bucket: getEnv('STORAGE_BUCKET', 'okcms-media'),
      region: process.env['STORAGE_REGION'],
      endpoint: process.env['STORAGE_ENDPOINT'],
      accessKey: process.env['STORAGE_ACCESS_KEY'],
      secretKey: process.env['STORAGE_SECRET_KEY'],
    },
    worker: {
      mode: (process.env['WORKER_MODE'] as WorkerConfig['mode']) ?? 'docker',
      count: getEnvInt('WORKER_COUNT', 1),
      concurrency: getEnvInt('WORKER_CONCURRENCY', 5),
      retryAttempts: getEnvInt('WORKER_RETRY_ATTEMPTS', 3),
      retryDelay: getEnvInt('WORKER_RETRY_DELAY', 1000),
    },
    cache: {
      ttl: getEnvInt('CACHE_TTL', 3600),
      prefix: getEnv('CACHE_PREFIX', 'bl:'),
    },
    plugins: {
      // Policy: no env -> full catalog (validation)
      allowedPermissions: getEnv('OKCMS_PLUGIN_PERMISSIONS', '')
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean),
      hookTimeoutMs: getEnvInt('OKCMS_PLUGIN_HOOK_TIMEOUT_MS', 5000),
      tenantLoadTtlMs: getEnvInt('OKCMS_PLUGIN_TENANT_TTL_MS', 30000),
      maxLoadedTenants: getEnvInt('OKCMS_PLUGIN_MAX_TENANTS', 100),
    },
  };
  validateProductionConfig(config);
  return config;
}

let _config: Config | null = null;

export function getConfig(): Config {
  if (!_config) {
    _config = loadConfig();
  }
  return _config;
}

export function resetConfig(): void {
  _config = null;
}
