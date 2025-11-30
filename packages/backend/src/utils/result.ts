/**
 * Result type for error handling without exceptions.
 * Based on functional programming Result/Either pattern.
 *
 * @template T - Success value type
 * @template E - Error type (defaults to Error)
 *
 * @example
 * ```typescript
 * function divide(a: number, b: number): Result<number> {
 *   if (b === 0) {
 *     return err(new Error('Division by zero'));
 *   }
 *   return ok(a / b);
 * }
 *
 * const result = divide(10, 2);
 * if (result.success) {
 *   console.log(result.data); // 5
 * } else {
 *   console.error(result.error.message);
 * }
 * ```
 */
export type Result<T, E = Error> =
  | { success: true; data: T }
  | { success: false; error: E };

/**
 * Creates a successful Result.
 *
 * @template T - Success value type
 * @param data - The success value
 * @returns A successful Result containing the data
 */
export function ok<T>(data: T): Result<T, never> {
  return { success: true, data };
}

/**
 * Creates a failed Result.
 *
 * @template E - Error type
 * @param error - The error value
 * @returns A failed Result containing the error
 */
export function err<E = Error>(error: E): Result<never, E> {
  return { success: false, error };
}

/**
 * Maps the success value of a Result to a new value.
 *
 * @template T - Original success type
 * @template U - New success type
 * @template E - Error type
 * @param result - The Result to map
 * @param fn - Function to transform the success value
 * @returns A new Result with the transformed value
 */
export function map<T, U, E>(
  result: Result<T, E>,
  fn: (data: T) => U
): Result<U, E> {
  if (result.success) {
    return ok(fn(result.data));
  }
  return result;
}

/**
 * Maps the error value of a Result to a new error.
 *
 * @template T - Success type
 * @template E - Original error type
 * @template F - New error type
 * @param result - The Result to map
 * @param fn - Function to transform the error value
 * @returns A new Result with the transformed error
 */
export function mapErr<T, E, F>(
  result: Result<T, E>,
  fn: (error: E) => F
): Result<T, F> {
  if (!result.success) {
    return err(fn(result.error));
  }
  return result;
}

/**
 * Chains multiple Result-returning operations together.
 * Also known as flatMap or bind.
 *
 * @template T - Original success type
 * @template U - New success type
 * @template E - Error type
 * @param result - The Result to chain
 * @param fn - Function that returns a new Result
 * @returns The result of the chained operation
 */
export function andThen<T, U, E>(
  result: Result<T, E>,
  fn: (data: T) => Result<U, E>
): Result<U, E> {
  if (result.success) {
    return fn(result.data);
  }
  return result;
}

/**
 * Unwraps a Result, returning the success value or throwing the error.
 * Use with caution - defeats the purpose of Result type.
 *
 * @template T - Success type
 * @template E - Error type
 * @param result - The Result to unwrap
 * @returns The success value
 * @throws The error if Result is a failure
 */
export function unwrap<T, E extends Error>(result: Result<T, E>): T {
  if (result.success) {
    return result.data;
  }
  throw result.error;
}

/**
 * Unwraps a Result, returning the success value or a default.
 *
 * @template T - Success type
 * @template E - Error type
 * @param result - The Result to unwrap
 * @param defaultValue - Value to return if Result is a failure
 * @returns The success value or default
 */
export function unwrapOr<T, E>(result: Result<T, E>, defaultValue: T): T {
  if (result.success) {
    return result.data;
  }
  return defaultValue;
}

/**
 * Wraps an async function to catch errors and return a Result.
 *
 * @template T - Success type
 * @param fn - Async function that may throw
 * @returns A Result containing either the success value or error
 *
 * @example
 * ```typescript
 * const result = await tryCatch(async () => {
 *   const response = await fetch('/api/data');
 *   return response.json();
 * });
 * ```
 */
export async function tryCatch<T>(
  fn: () => Promise<T>
): Promise<Result<T, Error>> {
  try {
    const data = await fn();
    return ok(data);
  } catch (error) {
    return err(error instanceof Error ? error : new Error(String(error)));
  }
}

/**
 * Synchronous version of tryCatch.
 *
 * @template T - Success type
 * @param fn - Function that may throw
 * @returns A Result containing either the success value or error
 */
export function tryCatchSync<T>(fn: () => T): Result<T, Error> {
  try {
    const data = fn();
    return ok(data);
  } catch (error) {
    return err(error instanceof Error ? error : new Error(String(error)));
  }
}

/**
 * Application-specific error types for better type safety.
 */
export class ValidationError extends Error {
  constructor(message: string, public readonly field?: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class AnalysisError extends Error {
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = 'AnalysisError';
  }
}

export class ProcessingError extends Error {
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = 'ProcessingError';
  }
}

export class BlockedPromptError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BlockedPromptError';
  }
}

export class TimeoutError extends Error {
  constructor(message: string, public readonly timeoutMs: number) {
    super(message);
    this.name = 'TimeoutError';
  }
}
