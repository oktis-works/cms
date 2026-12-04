// @oktis-works/core - Cache Layer (in-memory, Redis optional via external adapter)
// Para deployments multi-instância, use um adaptador Redis externo.
// O cache em memória é suficiente para single-instance e degrada graciosamente.

import type { CacheConfig, RedisConfig } from '../../config/index.js';
import { createCacheWithRedisFallback } from './redis-adapter.js';

export interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

export class MemoryCache {
  private store = new Map<string, CacheEntry<unknown>>();
  private config: CacheConfig;

  constructor(config: CacheConfig) {
    this.config = config;
  }

  async get<T>(key: string): Promise<T | null> {
    const entry = this.store.get(key);
    if (!entry) return null;

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }

    return entry.value as T;
  }

  async set<T>(key: string, value: T, ttl?: number): Promise<void> {
    const resolvedTtl = ttl ?? this.config.ttl;
    const expiresAt = Date.now() + resolvedTtl * 1000;

    this.store.set(key, { value, expiresAt });
  }

  async del(key: string): Promise<void> {
    this.store.delete(key);
  }

  async has(key: string): Promise<boolean> {
    const entry = this.store.get(key);
    if (!entry) return false;

    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return false;
    }

    return true;
  }

  async clear(): Promise<void> {
    this.store.clear();
  }

  async keys(pattern?: string): Promise<string[]> {
    const allKeys = Array.from(this.store.keys());
    if (!pattern) return allKeys;

    const regex = new RegExp(`^${pattern.replace(/\*/g, '.*')}$`);
    return allKeys.filter(key => regex.test(key));
  }

  async cleanup(): Promise<number> {
    const now = Date.now();
    let removed = 0;

    for (const [key, entry] of this.store.entries()) {
      if (now > entry.expiresAt) {
        this.store.delete(key);
        removed++;
      }
    }

    return removed;
  }

  get size(): number {
    return this.store.size;
  }

  async close(): Promise<void> {
    // No-op for in-memory cache
  }
}

export interface CacheAdapter {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttl?: number): Promise<void>;
  del(key: string): Promise<void>;
  has(key: string): Promise<boolean>;
  /** Lista chaves (glob opcional, ex.: `user:*`) sem o prefixo. */
  keys(pattern?: string): Promise<string[]>;
  /** Remove entradas expiradas. Redis já expira via TTL nativamente — implementação pode retornar 0. */
  cleanup(): Promise<number>;
  /** Fecha a conexão (apenas para Redis adapter). */
  close?: () => Promise<void>;
}

let _cache: CacheAdapter | null = null;

export function getCache(): CacheAdapter {
  if (!_cache) {
    throw new Error('Cache not initialized. Call createCache() first.');
  }
  return _cache;
}

export async function createCache(config: CacheConfig, redisConfig?: RedisConfig): Promise<CacheAdapter> {
  // Se redisConfig não fornecido, pega do getConfig (lazy)
  if (!redisConfig) {
    const { getConfig } = await import('../../config/index.js');
    redisConfig = getConfig().redis;
  }
  _cache = await createCacheWithRedisFallback(config, redisConfig);
  return _cache;
}