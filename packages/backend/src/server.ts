import Fastify from 'fastify';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import { analyzeRoutes } from './routes/analyze.js';
import { feedbackRoutes } from './routes/feedback.js';
import { healthRoutes } from './routes/health.js';
import { errorHandler } from './middleware/errorHandler.js';
import { PipelineManager } from './pipelines/index.js';

export async function createServer() {
  const app = Fastify({ logger: true });

  // CORS - only allow local connections
  await app.register(cors, {
    origin: ['http://localhost:*', 'tauri://localhost'],
  });

  // Rate limiting
  await app.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
  });

  // Routes
  await app.register(healthRoutes, { prefix: '/api' });
  await app.register(analyzeRoutes, { prefix: '/api' });
  await app.register(feedbackRoutes, { prefix: '/api' });

  // Error handling
  app.setErrorHandler(errorHandler);

  // Ensure pipelines are ready
  if (!PipelineManager.isReady()) {
    await PipelineManager.initialize();
  }

  return app;
}
