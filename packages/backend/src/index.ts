import { configureModelCache } from './pipelines/cache.js';
import { PipelineManager } from './pipelines/index.js';
import { createServer } from './server.js';
import { logger } from './utils/logger.js';

async function main() {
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
  await server.listen({ port: 3847, host: '127.0.0.1' });

  logger.info('VectorWrite ready at http://localhost:3847');
}

main().catch((err) => {
  logger.error('Failed to start:', err);
  process.exit(1);
});
