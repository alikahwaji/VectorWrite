import type { FastifyError, FastifyRequest, FastifyReply } from 'fastify';
import { logger } from '../utils/logger.js';
import { ValidationError } from '../utils/validation.js';

export function errorHandler(
  error: FastifyError & { code?: string },
  request: FastifyRequest,
  reply: FastifyReply
) {
  logger.error({ err: error, url: request.url }, 'Request error');

  // Academic integrity violations (blocked prompts)
  if (error.code === 'BLOCKED_PROMPT') {
    return reply.status(400).send({
      success: false,
      error: {
        code: 'BLOCKED_PROMPT',
        message: error.message || 'This request violates academic integrity guidelines.',
        help: 'VectorWrite provides feedback and suggestions, not content generation.',
      },
    });
  }

  // Rate limit error
  if (error.statusCode === 429) {
    return reply.status(429).send({
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests. Please slow down.',
        retryAfter: 60,
      },
    });
  }

  // JSON parsing errors
  if (error.code?.startsWith('FST_ERR_CTP_') || error.message?.includes('JSON')) {
    return reply.status(400).send({
      success: false,
      error: {
        code: 'INVALID_JSON',
        message: 'Invalid JSON in request body',
      },
    });
  }

  // Validation errors (from Zod or custom validators)
  if (error.validation || error instanceof ValidationError) {
    return reply.status(400).send({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: error.message,
        details: error.validation,
      },
    });
  }

  // Model loading errors
  if (error.message?.includes('model') || error.message?.includes('pipeline')) {
    return reply.status(503).send({
      success: false,
      error: {
        code: 'MODEL_ERROR',
        message: 'AI model is currently loading or unavailable. Please try again in a moment.',
      },
    });
  }

  // Queue timeout errors
  if (error.message?.includes('timeout')) {
    return reply.status(504).send({
      success: false,
      error: {
        code: 'TIMEOUT',
        message: 'Request took too long to process. Please try with a shorter text.',
      },
    });
  }

  // Default error
  return reply.status(error.statusCode || 500).send({
    success: false,
    error: {
      code: error.code || 'INTERNAL_ERROR',
      message:
        process.env.NODE_ENV === 'production'
          ? 'An unexpected error occurred'
          : error.message,
    },
  });
}
