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

  // CORS - allow local development connections
  await app.register(cors, {
    origin: [
      'http://localhost:5173',
      'http://localhost:5174',
      'http://localhost:5175',
      'http://127.0.0.1:5173',
      'http://127.0.0.1:5174',
      'http://127.0.0.1:5175',
      'tauri://localhost',
    ],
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
