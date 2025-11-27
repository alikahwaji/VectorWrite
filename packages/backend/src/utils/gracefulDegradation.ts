/**
 * Graceful Degradation Utilities
 *
 * Provides fallback mechanisms when ML models fail,
 * allowing partial results instead of complete failures.
 */

import { logger } from './logger.js';

/**
 * Result of a degradable operation
 */
export interface DegradableResult<T> {
  /** The result data (may be partial or fallback) */
  data: T;
  /** Whether the result is degraded (fallback used) */
  degraded: boolean;
  /** Reason for degradation if applicable */
  degradedReason?: string;
  /** Time taken in milliseconds */
  durationMs: number;
}

/**
 * Configuration for degradable operations
 */
export interface DegradableConfig<T> {
  /** Name of the operation for logging */
  name: string;
  /** Timeout in milliseconds */
  timeoutMs?: number;
  /** Fallback value to use on failure */
  fallback: T;
  /** Whether to log errors */
  logErrors?: boolean;
}

/**
 * Execute an operation with graceful degradation
 * Returns fallback value on failure instead of throwing
 */
export async function withGracefulDegradation<T>(
  operation: () => Promise<T>,
  config: DegradableConfig<T>
): Promise<DegradableResult<T>> {
  const start = Date.now();
  const { name, timeoutMs = 30000, fallback, logErrors = true } = config;

  try {
    // Create timeout promise
    const timeoutPromise = new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error(`Operation '${name}' timed out`)), timeoutMs);
    });

    // Race operation against timeout
    const result = await Promise.race([operation(), timeoutPromise]);

    return {
      data: result,
      degraded: false,
      durationMs: Date.now() - start,
    };
  } catch (error) {
    const durationMs = Date.now() - start;
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';

    if (logErrors) {
      logger.warn(
        { operation: name, error: errorMessage, durationMs },
        `Operation '${name}' failed, using fallback`
      );
    }

    return {
      data: fallback,
      degraded: true,
      degradedReason: errorMessage,
      durationMs,
    };
  }
}

/**
 * Execute multiple operations with graceful degradation
 * Returns partial results if some operations fail
 */
export async function withPartialResults<T extends Record<string, unknown>>(
  operations: {
    [K in keyof T]: {
      operation: () => Promise<T[K]>;
      fallback: T[K];
      name: string;
    };
  }
): Promise<{
  results: T;
  degraded: boolean;
  degradedOperations: string[];
}> {
  const results: Partial<T> = {};
  const degradedOperations: string[] = [];

  const entries = Object.entries(operations) as Array<
    [keyof T, { operation: () => Promise<T[keyof T]>; fallback: T[keyof T]; name: string }]
  >;

  await Promise.all(
    entries.map(async ([key, { operation, fallback, name }]) => {
      const result = await withGracefulDegradation(operation, {
        name,
        fallback,
      });

      results[key] = result.data;

      if (result.degraded) {
        degradedOperations.push(name);
      }
    })
  );

  return {
    results: results as T,
    degraded: degradedOperations.length > 0,
    degradedOperations,
  };
}

/**
 * Retry an operation with exponential backoff
 */
export async function withRetry<T>(
  operation: () => Promise<T>,
  config: {
    name: string;
    maxRetries?: number;
    initialDelayMs?: number;
    maxDelayMs?: number;
    fallback?: T;
  }
): Promise<DegradableResult<T>> {
  const {
    name,
    maxRetries = 3,
    initialDelayMs = 100,
    maxDelayMs = 5000,
    fallback,
  } = config;

  const start = Date.now();
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const result = await operation();
      return {
        data: result,
        degraded: false,
        durationMs: Date.now() - start,
      };
    } catch (error) {
      lastError = error instanceof Error ? error : new Error('Unknown error');

      if (attempt < maxRetries) {
        const delay = Math.min(initialDelayMs * Math.pow(2, attempt), maxDelayMs);
        logger.debug(
          { operation: name, attempt: attempt + 1, delay },
          `Retrying operation '${name}'`
        );
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  // All retries failed
  if (fallback !== undefined) {
    logger.warn(
      { operation: name, error: lastError?.message },
      `All retries failed for '${name}', using fallback`
    );
    return {
      data: fallback,
      degraded: true,
      degradedReason: lastError?.message || 'All retries failed',
      durationMs: Date.now() - start,
    };
  }

  throw lastError;
}

/**
 * Check system health and return degradation status
 */
export function checkSystemHealth(): {
  healthy: boolean;
  issues: string[];
} {
  const issues: string[] = [];

  // Check memory usage
  const memUsage = process.memoryUsage();
  const heapUsedMB = memUsage.heapUsed / 1024 / 1024;
  const heapTotalMB = memUsage.heapTotal / 1024 / 1024;
  const heapUsagePercent = (heapUsedMB / heapTotalMB) * 100;

  if (heapUsagePercent > 90) {
    issues.push(`High memory usage: ${heapUsagePercent.toFixed(1)}%`);
  }

  // Check if heap is very large (potential memory leak)
  if (heapTotalMB > 1500) {
    issues.push(`Large heap size: ${heapTotalMB.toFixed(0)}MB`);
  }

  return {
    healthy: issues.length === 0,
    issues,
  };
}

/**
 * Default fallback values for common operations
 */
export const FALLBACK_VALUES = {
  tone: {
    primary: 'unknown',
    confidence: 0,
    breakdown: {},
  },
  classification: {
    labels: [],
  },
  embedding: [] as number[],
  readability: {
    fleschKincaid: 0,
    fleschReadingEase: 50,
    gunningFog: 0,
    avgSentenceLength: 0,
    avgSyllablesPerWord: 0,
    complexWordRatio: 0,
    passiveVoiceCount: 0,
    grade: 'Unknown',
    difficulty: 'standard' as const,
    issues: [],
  },
  clarity: {
    score: 50,
    level: 'fair' as const,
    factors: ['Analysis unavailable'],
  },
};
