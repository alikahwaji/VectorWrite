/**
 * Centralized Application Configuration
 *
 * All application settings are defined here with environment variable support.
 * This enables easy configuration across different environments without code changes.
 */

import { getHost, getNodeEnv, getPort } from '../utils/env.js';

/**
 * Server configuration
 */
export interface ServerConfig {
  port: number;
  host: string;
  requestTimeout: number;
  connectionTimeout: number;
  bodyLimit: number;
  trustProxy: boolean;
}

/**
 * Cache configuration for a specific cache type
 */
export interface CacheTypeConfig {
  maxSize: number;
  ttlMs: number;
}

/**
 * All cache configurations
 */
export interface CacheConfig {
  embeddings: CacheTypeConfig;
  readability: CacheTypeConfig;
  classification: CacheTypeConfig;
}

/**
 * Queue configuration for a specific queue type
 */
export interface QueueTypeConfig {
  maxConcurrent: number;
  taskTimeout: number;
}

/**
 * All queue configurations
 */
export interface QueueConfig {
  ml: QueueTypeConfig;
  analysis: QueueTypeConfig;
  quick: QueueTypeConfig;
}

/**
 * Rate limiting configuration
 */
export interface RateLimitConfig {
  max: number;
  timeWindow: string;
  addHeaders: {
    'x-ratelimit-limit': boolean;
    'x-ratelimit-remaining': boolean;
    'x-ratelimit-reset': boolean;
  };
}

/**
 * CORS configuration
 */
export interface CorsConfig {
  origin: string[];
  credentials: boolean;
}

/**
 * Logging configuration
 */
export interface LogConfig {
  level: string;
  prettyPrint: boolean;
}

/**
 * Complete application configuration
 */
export interface AppConfig {
  server: ServerConfig;
  cache: CacheConfig;
  queue: QueueConfig;
  rateLimit: RateLimitConfig;
  cors: CorsConfig;
  log: LogConfig;
  env: 'development' | 'production' | 'test';
}

/**
 * Parse integer from environment variable with fallback
 */
function parseEnvInt(key: string, defaultValue: number): number {
  const value = process.env[key];
  if (!value) return defaultValue;

  const parsed = parseInt(value, 10);
  return isNaN(parsed) ? defaultValue : parsed;
}

/**
 * Parse boolean from environment variable with fallback
 */
function parseEnvBool(key: string, defaultValue: boolean): boolean {
  const value = process.env[key];
  if (!value) return defaultValue;

  return value.toLowerCase() === 'true';
}

/**
 * Load server configuration
 */
function loadServerConfig(): ServerConfig {
  return {
    port: getPort(),
    host: getHost(),
    requestTimeout: parseEnvInt('REQUEST_TIMEOUT', 60000), // 60 seconds
    connectionTimeout: parseEnvInt('CONNECTION_TIMEOUT', 0), // No timeout
    bodyLimit: parseEnvInt('BODY_LIMIT', 1024 * 1024), // 1MB
    trustProxy: parseEnvBool('TRUST_PROXY', false),
  };
}

/**
 * Load cache configuration
 */
function loadCacheConfig(): CacheConfig {
  return {
    embeddings: {
      maxSize: parseEnvInt('CACHE_EMBEDDINGS_SIZE', 500),
      ttlMs: parseEnvInt('CACHE_EMBEDDINGS_TTL', 1000 * 60 * 30), // 30 minutes
    },
    readability: {
      maxSize: parseEnvInt('CACHE_READABILITY_SIZE', 200),
      ttlMs: parseEnvInt('CACHE_READABILITY_TTL', 1000 * 60 * 15), // 15 minutes
    },
    classification: {
      maxSize: parseEnvInt('CACHE_CLASSIFICATION_SIZE', 200),
      ttlMs: parseEnvInt('CACHE_CLASSIFICATION_TTL', 1000 * 60 * 20), // 20 minutes
    },
  };
}

/**
 * Load queue configuration
 */
function loadQueueConfig(): QueueConfig {
  return {
    ml: {
      maxConcurrent: parseEnvInt('QUEUE_ML_CONCURRENT', 1),
      taskTimeout: parseEnvInt('QUEUE_ML_TIMEOUT', 30000), // 30 seconds
    },
    analysis: {
      maxConcurrent: parseEnvInt('QUEUE_ANALYSIS_CONCURRENT', 2),
      taskTimeout: parseEnvInt('QUEUE_ANALYSIS_TIMEOUT', 15000), // 15 seconds
    },
    quick: {
      maxConcurrent: parseEnvInt('QUEUE_QUICK_CONCURRENT', 3),
      taskTimeout: parseEnvInt('QUEUE_QUICK_TIMEOUT', 5000), // 5 seconds
    },
  };
}

/**
 * Load rate limiting configuration
 */
function loadRateLimitConfig(): RateLimitConfig {
  return {
    max: parseEnvInt('RATE_LIMIT_MAX', 100),
    timeWindow: process.env.RATE_LIMIT_WINDOW || '1 minute',
    addHeaders: {
      'x-ratelimit-limit': true,
      'x-ratelimit-remaining': true,
      'x-ratelimit-reset': true,
    },
  };
}

/**
 * Load CORS configuration
 */
function loadCorsConfig(): CorsConfig {
  const env = getNodeEnv();

  // Custom origins from environment (comma-separated)
  const customOrigins = process.env.CORS_ORIGINS?.split(',').map(o => o.trim());

  if (customOrigins && customOrigins.length > 0) {
    return {
      origin: customOrigins,
      credentials: parseEnvBool('CORS_CREDENTIALS', false),
    };
  }

  // Default origins based on environment
  const origin = env === 'production'
    ? ['tauri://localhost'] // Production: Only allow Tauri app
    : [
        // Development: Allow local dev servers and Tauri
        'http://localhost:5173',
        'http://localhost:5174',
        'http://localhost:5175',
        'http://127.0.0.1:5173',
        'http://127.0.0.1:5174',
        'http://127.0.0.1:5175',
        'tauri://localhost',
      ];

  return {
    origin,
    credentials: false, // Explicitly disable credentials for security
  };
}

/**
 * Load logging configuration
 */
function loadLogConfig(): LogConfig {
  const env = getNodeEnv();

  return {
    level: process.env.LOG_LEVEL || (env === 'production' ? 'info' : 'debug'),
    prettyPrint: parseEnvBool('LOG_PRETTY', env !== 'production'),
  };
}

/**
 * Load complete application configuration
 * This is the main entry point for all configuration
 */
export function loadConfig(): AppConfig {
  const env = getNodeEnv();

  const config: AppConfig = {
    server: loadServerConfig(),
    cache: loadCacheConfig(),
    queue: loadQueueConfig(),
    rateLimit: loadRateLimitConfig(),
    cors: loadCorsConfig(),
    log: loadLogConfig(),
    env,
  };

  return config;
}

/**
 * Global configuration instance
 * Loaded once at application startup
 */
export const config = loadConfig();

/**
 * Validate configuration at startup
 * Throws if configuration is invalid
 */
export function validateConfig(cfg: AppConfig): void {
  // Validate server config
  if (cfg.server.port < 1024 || cfg.server.port > 65535) {
    throw new Error(`Invalid port: ${cfg.server.port}`);
  }

  if (cfg.server.bodyLimit < 1024 || cfg.server.bodyLimit > 10 * 1024 * 1024) {
    throw new Error(`Invalid body limit: ${cfg.server.bodyLimit}`);
  }

  // Validate cache config
  Object.entries(cfg.cache).forEach(([name, cacheConfig]) => {
    if (cacheConfig.maxSize < 1 || cacheConfig.maxSize > 10000) {
      throw new Error(`Invalid cache size for ${name}: ${cacheConfig.maxSize}`);
    }

    if (cacheConfig.ttlMs < 1000 || cacheConfig.ttlMs > 24 * 60 * 60 * 1000) {
      throw new Error(`Invalid cache TTL for ${name}: ${cacheConfig.ttlMs}`);
    }
  });

  // Validate queue config
  Object.entries(cfg.queue).forEach(([name, queueConfig]) => {
    if (queueConfig.maxConcurrent < 1 || queueConfig.maxConcurrent > 10) {
      throw new Error(`Invalid max concurrent for ${name} queue: ${queueConfig.maxConcurrent}`);
    }

    if (queueConfig.taskTimeout < 1000 || queueConfig.taskTimeout > 120000) {
      throw new Error(`Invalid task timeout for ${name} queue: ${queueConfig.taskTimeout}`);
    }
  });

  // Validate rate limit config
  if (cfg.rateLimit.max < 1 || cfg.rateLimit.max > 10000) {
    throw new Error(`Invalid rate limit max: ${cfg.rateLimit.max}`);
  }

  // Validate CORS config
  if (!cfg.cors.origin || cfg.cors.origin.length === 0) {
    throw new Error('CORS origin cannot be empty');
  }
}

// Validate configuration on load
validateConfig(config);
