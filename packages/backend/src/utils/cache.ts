/**
 * LRU Cache for Analysis Results
 *
 * Caches embeddings and readability results to avoid redundant computation.
 * Uses content hashing for cache keys.
 */

import { createHash } from 'crypto';
import { LRUCache } from 'lru-cache';
import { logger } from './logger.js';
import { config } from '../config/index.js';

/**
 * Cache configuration
 */
export interface CacheConfig {
  /** Maximum number of items in cache */
  maxSize: number;
  /** Time-to-live in milliseconds */
  ttlMs: number;
  /** Name for logging */
  name: string;
}

/**
 * Cache statistics
 */
export interface CacheStats {
  hits: number;
  misses: number;
  size: number;
  maxSize: number;
  hitRate: number;
}

/**
 * Generic result cache with TTL and LRU eviction
 */
export class ResultCache<T> {
  private cache: LRUCache<string, T>;
  private stats = { hits: 0, misses: 0 };
  private name: string;

  constructor(config: CacheConfig) {
    this.name = config.name;
    this.cache = new LRUCache<string, T>({
      max: config.maxSize,
      ttl: config.ttlMs,
      updateAgeOnGet: true, // Reset TTL on access
      allowStale: false,
    });

    logger.info(`Cache '${this.name}' initialized (max: ${config.maxSize}, ttl: ${config.ttlMs}ms)`);
  }

  /**
   * Generate a hash key from input text
   */
  private hash(input: string): string {
    return createHash('sha256').update(input).digest('hex').slice(0, 16);
  }

  /**
   * Get a cached result
   */
  get(key: string): T | undefined {
    const hash = this.hash(key);
    const result = this.cache.get(hash);

    if (result !== undefined) {
      this.stats.hits++;
      logger.debug({ cache: this.name, hit: true }, 'Cache hit');
      return result;
    }

    this.stats.misses++;
    logger.debug({ cache: this.name, hit: false }, 'Cache miss');
    return undefined;
  }

  /**
   * Store a result in cache
   */
  set(key: string, value: T): void {
    const hash = this.hash(key);
    this.cache.set(hash, value);
    logger.debug({ cache: this.name, size: this.cache.size }, 'Cache set');
  }

  /**
   * Check if a key exists in cache
   */
  has(key: string): boolean {
    return this.cache.has(this.hash(key));
  }

  /**
   * Delete a specific key
   */
  delete(key: string): boolean {
    return this.cache.delete(this.hash(key));
  }

  /**
   * Clear all cached items
   */
  clear(): void {
    this.cache.clear();
    this.stats = { hits: 0, misses: 0 };
    logger.info({ cache: this.name }, 'Cache cleared');
  }

  /**
   * Get cache statistics
   */
  getStats(): CacheStats {
    const total = this.stats.hits + this.stats.misses;
    return {
      hits: this.stats.hits,
      misses: this.stats.misses,
      size: this.cache.size,
      maxSize: this.cache.max,
      hitRate: total > 0 ? this.stats.hits / total : 0,
    };
  }

  /**
   * Get or compute a value
   * If cached, returns cached value. Otherwise, computes and caches.
   */
  async getOrCompute(key: string, compute: () => Promise<T>): Promise<T> {
    const cached = this.get(key);
    if (cached !== undefined) {
      return cached;
    }

    const result = await compute();
    this.set(key, result);
    return result;
  }
}

// ============================================================================
// Pre-configured caches for different data types
// ============================================================================

/**
 * Cache for embedding vectors
 * - Larger cache since embeddings are frequently reused
 * - Longer TTL since embeddings don't change for same text
 */
export const embeddingCache = new ResultCache<number[]>({
  name: 'embeddings',
  maxSize: config.cache.embeddings.maxSize,
  ttlMs: config.cache.embeddings.ttlMs,
});

/**
 * Cache for readability analysis results
 * - Medium cache size
 * - Shorter TTL since analysis might be refined
 */
export const readabilityCache = new ResultCache<any>({
  name: 'readability',
  maxSize: config.cache.readability.maxSize,
  ttlMs: config.cache.readability.ttlMs,
});

/**
 * Cache for classification results
 * - Smaller cache since classifications are quick
 * - Medium TTL
 */
export const classificationCache = new ResultCache<any>({
  name: 'classification',
  maxSize: config.cache.classification.maxSize,
  ttlMs: config.cache.classification.ttlMs,
});

/**
 * Get all cache statistics
 */
export function getAllCacheStats(): Record<string, CacheStats> {
  return {
    embeddings: embeddingCache.getStats(),
    readability: readabilityCache.getStats(),
    classification: classificationCache.getStats(),
  };
}

/**
 * Clear all caches
 */
export function clearAllCaches(): void {
  embeddingCache.clear();
  readabilityCache.clear();
  classificationCache.clear();
  logger.info('All caches cleared');
}
