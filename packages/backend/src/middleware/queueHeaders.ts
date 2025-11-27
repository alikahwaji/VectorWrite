/**
 * Queue Position Headers Middleware
 *
 * Adds queue position and wait time information to response headers
 * for better UX when dealing with queued requests
 */

import type { FastifyRequest, FastifyReply } from 'fastify';
import { queues } from '../utils/queue.js';

/**
 * Add queue statistics to response headers
 */
export async function addQueueHeaders(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  // Add queue stats to headers after response
  reply.addHook('onSend', async (request, reply, payload) => {
    // Get stats from all queues
    const mlStats = queues.ml.getStats();
    const analysisStats = queues.analysis.getStats();
    const quickStats = queues.quick.getStats();

    // Total queue size across all queues
    const totalQueueSize =
      mlStats.queueSize + analysisStats.queueSize + quickStats.queueSize;

    // Add headers
    reply.header('x-queue-ml-size', mlStats.queueSize.toString());
    reply.header('x-queue-ml-running', mlStats.running.toString());
    reply.header('x-queue-analysis-size', analysisStats.queueSize.toString());
    reply.header('x-queue-analysis-running', analysisStats.running.toString());
    reply.header('x-queue-quick-size', quickStats.queueSize.toString());
    reply.header('x-queue-quick-running', quickStats.running.toString());
    reply.header('x-queue-total-size', totalQueueSize.toString());

    // System load indicator (percentage of queues that are full)
    const mlLoad = (mlStats.queueSize / 10) * 100; // Assume max reasonable queue is 10
    const analysisLoad = (analysisStats.queueSize / 10) * 100;
    const quickLoad = (quickStats.queueSize / 10) * 100;
    const systemLoad = Math.round(
      Math.max(mlLoad, analysisLoad, quickLoad)
    );

    reply.header('x-system-load', Math.min(100, systemLoad).toString());

    return payload;
  });
}

/**
 * Fastify plugin for queue headers
 */
export async function queueHeadersPlugin(
  app: any,
  options: any
): Promise<void> {
  app.addHook('onRequest', addQueueHeaders);
}
