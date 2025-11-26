import { configureModelCache } from './pipelines/cache.js';
import { PipelineManager } from './pipelines/index.js';
import { createServer } from './server.js';
import { logger } from './utils/logger.js';
import { getPort, getHost } from './utils/env.js';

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
}

main().catch((err) => {
  logger.error('Failed to start:', err);
  process.exit(1);
});
