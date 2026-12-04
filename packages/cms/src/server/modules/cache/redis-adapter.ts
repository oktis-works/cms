// @oktis-works/cms - Optional Redis Cache Adapter
// Loaded only when REDIS_ADAPTER env is set (ioredis|redis).
// Core does NOT depend on ioredis/redis — this file is a pure extension point.

import type { CacheConfig, RedisConfig } from '../../config/index.js';
import type { CacheAdapter } from './index.js';

let _redisModule: { createClient: any; Cluster?: any } | null = null;
let _ioredisModule: any = null;

async function loadRedisDriver(redisConfig: RedisConfig): Promise<{ client: any; isCluster: boolean }> {
  const driver = redisConfig.cluster ? 'ioredis' : (process.env['REDIS_DRIVER'] ?? 'redis');

  if (driver === 'ioredis' || redisConfig.cluster) {
    if (!_ioredisModule) {
      _ioredisModule = await import('ioredis');
    }
    const Redis = _ioredisModule.default ?? _ioredisModule;
    if (redisConfig.cluster) {
      const cluster = new Redis.Cluster([{ host: redisConfig.host, port: redisConfig.port }], {
        scaleReads: 'slave',
        redisOptions: { password: redisConfig.password, db: redisConfig.db },
      });
      return { client: cluster, isCluster: true };
    }
    const client = new Redis({
      host: redisConfig.host,
      port: redisConfig.port,
      password: redisConfig.password,
      db: redisConfig.db,
      lazyConnect: true,
      maxRetriesPerRequest: 3,
      enableOfflineQueue: false,
    });
    await client.connect().catch(() => { /* connection validated on first use */ });
    return { client, isCluster: false };
  }

  // Default: node-redis (ioredis-free)
  if (!_redisModule) {
    const redisMod = await import('redis');
    _redisModule = redisMod.default ?? redisMod;
  }
  const { createClient } = _redisModule;
  const url = redisConfig.password
    ? `redis://:${redisConfig.password}@${redisConfig.host}:${redisConfig.port}/${redisConfig.db ?? 0}`
    : `redis://${redisConfig.host}:${redisConfig.port}/${redisConfig.db ?? 0}`;
  const client = createClient({ url });
  client.on('error', (err: Error) => console.error('[Redis Adapter] Client error:', err));
  await client.connect();
  return { client, isCluster: false };
}

export async function createRedisCache(config: CacheConfig, redisConfig: RedisConfig): Promise<CacheAdapter> {
  if (redisConfig.enabled === false || redisConfig.host === 'disabled') {
    throw new Error('Redis explicitly disabled');
  }

  const { client, isCluster } = await loadRedisDriver(redisConfig);
  const prefix = config.prefix;

  const adapter: CacheAdapter = {
    async get<T>(key: string): Promise<T | null> {
      const value = await client.get(`${prefix}${key}`);
      return value ? JSON.parse(value) : null;
    },

    async set<T>(key: string, value: T, ttl?: number): Promise<void> {
      const t = ttl ?? config.ttl;
      await client.set(`${prefix}${key}`, JSON.stringify(value), { EX: t });
    },

    async del(key: string): Promise<void> {
      await client.del(`${prefix}${key}`);
    },

    async has(key: string): Promise<boolean> {
      return (await client.exists(`${prefix}${key}`)) === 1;
    },

    async keys(pattern?: string): Promise<string[]> {
      const searchPattern = `${prefix}${pattern ?? '*'}`;
      let found: string[];
      if (isCluster) {
        // ioredis Cluster doesn't support KEYS — use SCAN
        found = [];
        for await (const key of client.scanStream({ match: searchPattern, count: 100 })) {
          found.push(key);
        }
      } else {
        found = await client.keys(searchPattern);
      }
      return found.map((k: string) => (k.startsWith(prefix) ? k.slice(prefix.length) : k));
    },

    async cleanup(): Promise<number> {
      // Redis expires keys via TTL natively
      return 0;
    },

    async close(): Promise<void> {
      await client.quit().catch(() => undefined);
    },
  };

  console.log(`[Cache] Using Redis adapter (${isCluster ? 'cluster' : 'standalone'})`);
  return adapter;
}

/**
 * Factory to be called from bootstrap when REDIS_ADAPTER is configured.
 * Returns null if Redis not configured (falls back to MemoryCache).
 */
export async function createCacheWithRedisFallback(
  cacheConfig: CacheConfig,
  redisConfig?: RedisConfig
): Promise<CacheAdapter> {
  // Se REDIS_ADAPTER não está definido, usa memória (padrão)
  if (!process.env['REDIS_ADAPTER'] && (!redisConfig || redisConfig.host === 'disabled' || redisConfig.enabled === false)) {
    const { MemoryCache } = await import('./index.js');
    console.log('[Cache] Using in-memory store (set REDIS_ADAPTER=ioredis|redis for Redis)');
    return new (await import('./index.js')).MemoryCache(cacheConfig);
  }

  try {
    if (!redisConfig) {
      const { getConfig } = await import('../../config/index.js');
      redisConfig = getConfig().redis;
    }
    return await createRedisCache(cacheConfig, redisConfig);
  } catch (err) {
    console.warn('[Cache] Redis adapter failed, falling back to in-memory:', err instanceof Error ? err.message : String(err));
    const { MemoryCache } = await import('./index.js');
    return new (await import('./index.js')).MemoryCache(cacheConfig);
  }
}