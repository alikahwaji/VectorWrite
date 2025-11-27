/**
 * Input Sanitization Middleware
 *
 * Sanitizes all incoming text fields to prevent XSS, injection attacks,
 * and ensure consistent input format.
 */

import type { FastifyRequest, FastifyReply } from 'fastify';
import { PromptValidator } from '../utils/validation.js';
import { logger } from '../utils/logger.js';

/**
 * Recursively sanitize string fields in an object
 */
function sanitizeObject(obj: Record<string, unknown>, depth = 0): Record<string, unknown> {
  // Prevent infinite recursion
  if (depth > 5) return obj;

  const sanitized: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      // Sanitize string fields
      sanitized[key] = PromptValidator.sanitizeInput(value);
    } else if (Array.isArray(value)) {
      // Sanitize arrays of strings
      sanitized[key] = value.map((item) => {
        if (typeof item === 'string') {
          return PromptValidator.sanitizeInput(item);
        } else if (typeof item === 'object' && item !== null) {
          return sanitizeObject(item as Record<string, unknown>, depth + 1);
        }
        return item;
      });
    } else if (typeof value === 'object' && value !== null) {
      // Recursively sanitize nested objects
      sanitized[key] = sanitizeObject(value as Record<string, unknown>, depth + 1);
    } else {
      // Pass through non-string values unchanged
      sanitized[key] = value;
    }
  }

  return sanitized;
}

/**
 * Fastify hook to sanitize all incoming request bodies
 */
export async function sanitizeRequestBody(
  request: FastifyRequest,
  _reply: FastifyReply
): Promise<void> {
  if (!request.body || typeof request.body !== 'object') {
    return;
  }

  try {
    const originalBody = request.body as Record<string, unknown>;
    const sanitizedBody = sanitizeObject(originalBody);

    // Log if sanitization changed anything (for debugging)
    const originalJson = JSON.stringify(originalBody);
    const sanitizedJson = JSON.stringify(sanitizedBody);

    if (originalJson !== sanitizedJson) {
      logger.debug({
        requestId: (request as any).id,
        changed: true,
      }, 'Request body sanitized');
    }

    // Replace request body with sanitized version
    (request as any).body = sanitizedBody;
  } catch (error) {
    logger.error({ error }, 'Failed to sanitize request body');
    // Continue with original body if sanitization fails
  }
}

/**
 * Validate Content-Type header for POST/PUT/PATCH requests
 */
export async function validateContentType(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  const method = request.method.toUpperCase();

  // Only validate for methods that typically have bodies
  if (!['POST', 'PUT', 'PATCH'].includes(method)) {
    return;
  }

  const contentType = request.headers['content-type'];

  // Allow requests without body
  if (!request.body) {
    return;
  }

  // Require JSON content type
  if (!contentType?.includes('application/json')) {
    return reply.status(415).send({
      success: false,
      error: {
        code: 'UNSUPPORTED_MEDIA_TYPE',
        message: 'Content-Type must be application/json',
      },
    });
  }
}

/**
 * Validate request body size
 */
export function createBodySizeValidator(maxSizeBytes: number = 1024 * 1024) {
  return async function validateBodySize(
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<void> {
    const contentLength = request.headers['content-length'];

    if (contentLength && parseInt(contentLength, 10) > maxSizeBytes) {
      return reply.status(413).send({
        success: false,
        error: {
          code: 'PAYLOAD_TOO_LARGE',
          message: `Request body exceeds maximum size of ${Math.round(maxSizeBytes / 1024)}KB`,
        },
      });
    }
  };
}

/**
 * Strip potentially dangerous fields from request body
 */
const DANGEROUS_FIELDS = ['__proto__', 'constructor', 'prototype'];

export async function stripDangerousFields(
  request: FastifyRequest,
  _reply: FastifyReply
): Promise<void> {
  if (!request.body || typeof request.body !== 'object') {
    return;
  }

  function stripFields(obj: Record<string, unknown>): void {
    // Strip dangerous fields from current level
    for (const field of DANGEROUS_FIELDS) {
      if (field in obj) {
        delete obj[field];
        logger.warn({ field }, 'Stripped dangerous field from request');
      }
    }

    // Recursively check nested objects and arrays
    for (const value of Object.values(obj)) {
      if (Array.isArray(value)) {
        // Check each item in the array
        value.forEach(item => {
          if (typeof item === 'object' && item !== null) {
            stripFields(item as Record<string, unknown>);
          }
        });
      } else if (typeof value === 'object' && value !== null) {
        // Recursively check nested objects
        stripFields(value as Record<string, unknown>);
      }
    }
  }

  stripFields(request.body as Record<string, unknown>);
}

/**
 * Combined sanitization plugin for Fastify
 */
export async function sanitizationPlugin(app: any): Promise<void> {
  // Validate content type
  app.addHook('preValidation', validateContentType);

  // Strip dangerous fields
  app.addHook('preValidation', stripDangerousFields);

  // Sanitize request body
  app.addHook('preHandler', sanitizeRequestBody);

  // Validate body size (1MB default)
  app.addHook('preValidation', createBodySizeValidator(1024 * 1024));

  logger.info('Sanitization middleware registered');
}
