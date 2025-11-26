import type { FastifyInstance } from 'fastify';
import { PipelineManager } from '../pipelines/index.js';
import { queues } from '../utils/queue.js';

export async function healthRoutes(app: FastifyInstance) {
  /**
   * GET /health - Basic health check
   */
  app.get('/health', async () => {
    const status = PipelineManager.getStatus();
    const allReady =
      status.classifier === 'ready' &&
      status.generator === 'ready' &&
      status.embedder === 'ready';
    const hasError =
      status.classifier === 'error' ||
      status.generator === 'error' ||
      status.embedder === 'error';

    return {
      status: hasError ? 'degraded' : allReady ? 'ok' : 'loading',
      version: '1.0.0',
      pipelines: {
        ready: allReady,
      },
      uptime: process.uptime(),
    };
  });

  /**
   * GET /health/detailed - Detailed health with queue stats and pipeline status
   */
  app.get('/health/detailed', async () => {
    const status = PipelineManager.getStatus();
    const allReady =
      status.classifier === 'ready' &&
      status.generator === 'ready' &&
      status.embedder === 'ready';
    const hasError =
      status.classifier === 'error' ||
      status.generator === 'error' ||
      status.embedder === 'error';

    return {
      status: hasError ? 'degraded' : allReady ? 'ok' : 'loading',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      pipelines: {
        ready: allReady,
        classifier: status.classifier,
        generator: status.generator,
        embedder: status.embedder,
        loadTimeMs: status.loadTimeMs,
        lastError: status.lastError,
      },
      queues: {
        ml: queues.ml.getStats(),
        analysis: queues.analysis.getStats(),
        quick: queues.quick.getStats(),
      },
      system: {
        uptime: process.uptime(),
        memory: process.memoryUsage(),
        platform: process.platform,
        nodeVersion: process.version,
      },
    };
  });
}
