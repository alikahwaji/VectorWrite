/**
 * Request Tracing Middleware
 *
 * Adds unique request IDs for tracing requests through the system
 */

import type { FastifyRequest, FastifyReply } from 'fastify';
import { randomUUID } from 'crypto';

/**
 * Add request ID to each request for tracing
 */
export async function addRequestId(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  // Check if request already has an ID from client (e.g., from a proxy)
  const existingId = request.headers['x-request-id'] as string | undefined;

  // Use existing ID or generate a new one
  const requestId = existingId || randomUUID();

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
