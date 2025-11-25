import type { FastifyInstance } from 'fastify';
import { PipelineManager } from '../pipelines/index.js';
import { queues } from '../utils/queue.js';

export async function healthRoutes(app: FastifyInstance) {
  /**
   * GET /health - Basic health check
   */
  app.get('/health', async () => {
    const ready = PipelineManager.isReady();

    return {
      status: ready ? 'ok' : 'loading',
      version: '1.0.0',
      models: {
        classifier: ready ? 'ready' : 'loading',
        generator: ready ? 'ready' : 'loading',
        embedder: ready ? 'ready' : 'loading',
      },
      uptime: process.uptime(),
    };
  });

  /**
   * GET /health/detailed - Detailed health with queue stats
   */
  app.get('/health/detailed', async () => {
    const ready = PipelineManager.isReady();

    return {
      status: ready ? 'ok' : 'loading',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      models: {
        classifier: ready ? 'ready' : 'loading',
        generator: ready ? 'ready' : 'loading',
        embedder: ready ? 'ready' : 'loading',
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
