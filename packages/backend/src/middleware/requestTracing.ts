/**
 * Request Tracing Middleware
 *
 * Adds unique request IDs for tracing requests through the system
 */

import type { FastifyRequest, FastifyReply } from 'fastify';
import { randomUUID } from 'crypto';

/**
 * Validate UUID v4 format
 * Only accepts properly formatted UUIDs to prevent injection attacks
 */
function isValidUUID(id: string): boolean {
  const uuidV4Regex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidV4Regex.test(id);
}

/**
 * Add request ID to each request for tracing
 */
export async function addRequestId(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  // Check if request already has an ID from client (e.g., from a proxy)
  const existingId = request.headers['x-request-id'] as string | undefined;

  let requestId: string;

  // Only accept valid UUIDs from client, generate new one otherwise
  if (existingId && isValidUUID(existingId)) {
    requestId = existingId;
  } else {
    requestId = randomUUID();

    // Log if we rejected a client-provided ID for security monitoring
    if (existingId) {
      request.log.warn({
        rejectedId: existingId.substring(0, 20) + '...' // Truncate for safety
      }, 'Rejected invalid x-request-id from client');
    }
  }

  // Set the request ID on the request object
  request.id = requestId;

  // Add request ID to response headers for client-side tracing
  reply.header('x-request-id', requestId);
}

/**
 * Fastify plugin for request tracing
 */
export async function requestTracingPlugin(
  app: any,
  options: any
): Promise<void> {
  app.addHook('onRequest', addRequestId);
}
