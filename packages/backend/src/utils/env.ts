/**
 * Environment Variable Validation
 *
 * Validates and safely parses environment variables to prevent
 * configuration errors and security issues.
 */

import { logger } from './logger.js';

/**
 * Valid hosts for binding the server
 * Restricts to localhost only for security
 */
const ALLOWED_HOSTS = ['127.0.0.1', 'localhost', '::1'] as const;

/**
 * Port range constants
 */
const MIN_PORT = 1024; // Avoid privileged ports
const MAX_PORT = 65535; // Maximum valid port number

/**
 * Get and validate PORT from environment
 * @returns Validated port number (defaults to 3847)
 */
export function getPort(): number {
  const portStr = process.env.PORT;

  if (!portStr) {
    return 3847; // Default port
  }

  const port = parseInt(portStr, 10);

  // Check if parsing succeeded
  if (isNaN(port)) {
    logger.warn(`Invalid PORT "${portStr}", must be a number. Using default 3847.`);
    return 3847;
  }

  // Validate port range
  if (port < MIN_PORT || port > MAX_PORT) {
    logger.warn(
      `PORT ${port} is outside valid range (${MIN_PORT}-${MAX_PORT}). Using default 3847.`
    );
    return 3847;
  }

  return port;
}

/**
 * Get and validate HOST from environment
 * @returns Validated host string (defaults to '127.0.0.1')
 */
export function getHost(): string {
  const host = process.env.HOST;

  if (!host) {
    return '127.0.0.1'; // Default host
  }

  // Validate against allowed hosts
  if (!ALLOWED_HOSTS.includes(host as any)) {
    logger.warn(
      `HOST "${host}" is not allowed. For security, only localhost addresses are permitted: ${ALLOWED_HOSTS.join(', ')}. Using default 127.0.0.1.`
    );
    return '127.0.0.1';
  }

  return host;
}

/**
 * Get NODE_ENV with validation
 * @returns Validated environment ('development', 'production', or 'test')
 */
export function getNodeEnv(): 'development' | 'production' | 'test' {
  const env = process.env.NODE_ENV?.toLowerCase();

  if (env === 'production' || env === 'test') {
    return env;
  }

  return 'development';
}

/**
 * Check if running in development mode
 */
export function isDevelopment(): boolean {
  return getNodeEnv() === 'development';
}

/**
 * Check if running in production mode
 */
export function isProduction(): boolean {
  return getNodeEnv() === 'production';
}

/**
 * Check if running in test mode
 */
export function isTest(): boolean {
  return getNodeEnv() === 'test';
}
