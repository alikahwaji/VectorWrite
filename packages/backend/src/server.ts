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
import { config } from './config/index.js';

export async function createServer() {
  const app = Fastify({
    logger: true,
    requestTimeout: config.server.requestTimeout,
    connectionTimeout: config.server.connectionTimeout,
    bodyLimit: config.server.bodyLimit,
    trustProxy: config.server.trustProxy,
  });

  // CORS - environment-aware origin configuration
  await app.register(cors, {
    origin: config.cors.origin,
    credentials: config.cors.credentials,
  });

  // Rate limiting with headers
  await app.register(rateLimit, {
    max: config.rateLimit.max,
    timeWindow: config.rateLimit.timeWindow,
    addHeaders: config.rateLimit.addHeaders,
  });

  // Request tracing - add unique IDs to each request
  await app.register(requestTracingPlugin);

  // Queue position headers - provide queue feedback to clients
  await app.register(queueHeadersPlugin);

  // Input sanitization - sanitize all incoming text fields
  await app.register(sanitizationPlugin);

  // Response serialization - ensure consistent API response format
  app.addHook('onRequest', serializeResponse);

  // API Version Info endpoint
  app.get('/api/version', async () => ({
    version: 'v1',
    supportedVersions: ['v1'],
    deprecatedVersions: [],
  }));

  // API v1 routes (current)
  await app.register(healthRoutes, { prefix: '/api/v1' });
  await app.register(analyzeRoutes, { prefix: '/api/v1' });
  await app.register(feedbackRoutes, { prefix: '/api/v1' });

  // Legacy routes (backward compatibility - redirect to v1)
  // These maintain backward compatibility for existing clients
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
