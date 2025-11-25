import type { FastifyInstance } from 'fastify';
import { PipelineManager } from '../pipelines/index.js';

export async function healthRoutes(app: FastifyInstance) {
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
}
