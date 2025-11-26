import { configureModelCache } from './pipelines/cache.js';
import { PipelineManager } from './pipelines/index.js';
import { createServer } from './server.js';
import { logger } from './utils/logger.js';
import { getPort, getHost } from './utils/env.js';
import { queues } from './utils/queue.js';

async function main() {
  // Get validated configuration
  const port = getPort();
  const host = getHost();

  // Configure cache before anything else
  configureModelCache();

  logger.info('VectorWrite starting...');
  logger.info('Loading AI models (first run may take a few minutes)...');

  // Preload all models
  const loadStart = Date.now();
  await PipelineManager.initialize();
  logger.info(`Models loaded in ${Date.now() - loadStart}ms`);

  // Start server
  const server = await createServer();
  await server.listen({ port, host });

  logger.info(`VectorWrite ready at http://${host}:${port}`);

  // Graceful shutdown handler
  const shutdown = async (signal: string) => {
    logger.info(`${signal} received, shutting down gracefully...`);

    try {
      // Stop accepting new connections
      logger.info('Closing server...');
      await server.close();
      logger.info('Server closed');

      // Wait for queues to drain (with timeout)
      logger.info('Draining task queues...');
      const drainTimeout = 30000; // 30 seconds

      try {
        await Promise.race([
          Promise.all([
            queues.ml.drain(drainTimeout),
            queues.analysis.drain(drainTimeout),
            queues.quick.drain(drainTimeout),
          ]),
          new Promise((_, reject) =>
            setTimeout(
              () => reject(new Error('Overall drain timeout')),
              drainTimeout
            )
          ),
        ]);
        logger.info('All queues drained successfully');
      } catch (drainError) {
        logger.warn('Queue drain timeout, clearing remaining tasks:', drainError);
        queues.ml.clear();
        queues.analysis.clear();
        queues.quick.clear();
      }

      logger.info('Shutdown complete');
      process.exit(0);
    } catch (error) {
      logger.error('Error during shutdown:', error);
      process.exit(1);
    }
  };

  // Register shutdown handlers
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  // Handle uncaught errors
  process.on('uncaughtException', (error) => {
    logger.error('Uncaught exception:', error);
    shutdown('UNCAUGHT_EXCEPTION');
  });

  process.on('unhandledRejection', (reason, promise) => {
    logger.error('Unhandled rejection at:', promise, 'reason:', reason);
    shutdown('UNHANDLED_REJECTION');
  });
}

main().catch((err) => {
  logger.error('Failed to start:', err);
  process.exit(1);
});
