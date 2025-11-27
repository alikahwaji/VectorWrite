/**
 * Response Serialization Middleware
 *
 * Ensures all API responses follow the standard ApiResponse<T> format
 */

import type { FastifyReply, FastifyRequest } from 'fastify';
import type { ApiResponse, ApiError } from '@vectorwrite/shared';

/**
 * Serialize successful responses to ApiResponse format
 */
export async function serializeResponse(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  const originalSend = reply.send.bind(reply);

  // Override send to wrap responses
  reply.send = function (payload: any) {
    // Don't wrap health endpoints - they should return data directly
    if (request.url.startsWith('/api/health')) {
      return originalSend(payload);
    }

    // If already wrapped (has success property), return as-is
    if (payload && typeof payload === 'object' && 'success' in payload) {
      return originalSend(payload);
    }

    // Don't wrap error responses (4xx, 5xx)
    if (reply.statusCode >= 400) {
      return originalSend(payload);
    }

    // Wrap successful response in ApiResponse format
    const response: ApiResponse<any> = {
      success: true,
      data: payload,
    };

    return originalSend(response);
  };
}

/**
 * Create standardized error response
 */
export function createErrorResponse(
  code: string,
  message: string,
  field?: string,
  details?: Record<string, unknown>
): ApiResponse<never> {
  const error: ApiError = {
    code,
    message,
    ...(field && { field }),
    ...(details && { details }),
  };

  return {
    success: false,
    error,
  };
}

/**
 * Create standardized success response
 */
export function createSuccessResponse<T>(
  data: T,
  meta?: { processingTime?: number; textLength?: number }
): ApiResponse<T> {
  return {
    success: true,
    data,
    ...(meta && { meta }),
  };
}
