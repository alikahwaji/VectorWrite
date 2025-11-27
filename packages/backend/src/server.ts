import Fastify from 'fastify';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import { analyzeRoutes } from './routes/analyze.js';
import { feedbackRoutes } from './routes/feedback.js';
import { healthRoutes } from './routes/health.js';
import { errorHandler } from './middleware/errorHandler.js';
import { requestTracingPlugin } from './middleware/requestTracing.js';
import { serializeResponse } from './middleware/responseSerializer.js';
import { queueHeadersPlugin } from './middleware/queueHeaders.js';
import { sanitizationPlugin } from './middleware/sanitizer.js';
import { PipelineManager } from './pipelines/index.js';
import { getNodeEnv } from './utils/env.js';

export async function createServer() {
  const app = Fastify({
    logger: true,
    requestTimeout: 60000, // 60 seconds timeout for long-running ML operations
    connectionTimeout: 0, // No timeout for persistent connections
    bodyLimit: 1024 * 1024, // Explicit 1MB limit to prevent DoS via large payloads
    trustProxy: false, // Explicitly disable unless behind a proxy
  });

  // CORS - environment-aware origin configuration
  const allowedOrigins = getNodeEnv() === 'production'
    ? ['tauri://localhost'] // Production: Only allow Tauri app
    : [
        // Development: Allow local dev servers and Tauri
        'http://localhost:5173',
        'http://localhost:5174',
        'http://localhost:5175',
        'http://127.0.0.1:5173',
        'http://127.0.0.1:5174',
        'http://127.0.0.1:5175',
        'tauri://localhost',
      ];

  await app.register(cors, {
    origin: allowedOrigins,
    credentials: false, // Explicitly disable credentials for security
  });

  // Rate limiting with headers
  await app.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
    addHeaders: {
      'x-ratelimit-limit': true,
      'x-ratelimit-remaining': true,
      'x-ratelimit-reset': true,
    },
  });

  // Request tracing - add unique IDs to each request
  await app.register(requestTracingPlugin);

  // Queue position headers - provide queue feedback to clients
  await app.register(queueHeadersPlugin);

  // Input sanitization - sanitize all incoming text fields
  await app.register(sanitizationPlugin);

  // Response serialization - ensure consistent API response format
  app.addHook('onRequest', serializeResponse);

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
