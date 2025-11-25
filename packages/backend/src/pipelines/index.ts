import { ClassifierPipeline } from './classifier.js';
import { GeneratorPipeline } from './generator.js';
import { EmbedderPipeline } from './embedder.js';
import { logger } from '../utils/logger.js';

export class PipelineManager {
  private static initialized = false;
  private static initPromise: Promise<void> | null = null;

  /**
   * Warm up all pipelines on startup
   */
  static async initialize(): Promise<void> {
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      logger.info('Initializing ML pipelines...');
      const start = Date.now();

      await Promise.all([
        ClassifierPipeline.getInstance(),
        GeneratorPipeline.getInstance(),
        EmbedderPipeline.getInstance(),
      ]);

      this.initialized = true;
      logger.info(`Pipelines initialized in ${Date.now() - start}ms`);
    })();

    return this.initPromise;
  }

  static isReady(): boolean {
    return this.initialized;
  }
}

export { ClassifierPipeline, GeneratorPipeline, EmbedderPipeline };
