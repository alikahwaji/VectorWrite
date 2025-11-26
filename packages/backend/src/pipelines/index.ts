import { ClassifierPipeline } from './classifier.js';
import { GeneratorPipeline } from './generator.js';
import { EmbedderPipeline } from './embedder.js';
import { logger } from '../utils/logger.js';

/**
 * Pipeline loading status for health checks
 */
export interface PipelineStatus {
  classifier: 'pending' | 'loading' | 'ready' | 'error';
  generator: 'pending' | 'loading' | 'ready' | 'error';
  embedder: 'pending' | 'loading' | 'ready' | 'error';
  lastError?: string;
  loadTimeMs?: number;
}

/**
 * Centralised manager for all ML pipelines.
 * Handles graceful loading with retry logic and status tracking.
 */
export class PipelineManager {
  private static initialized = false;
  private static initPromise: Promise<void> | null = null;
  private static status: PipelineStatus = {
    classifier: 'pending',
    generator: 'pending',
    embedder: 'pending',
  };

  private static readonly MAX_RETRIES = 3;
  private static readonly RETRY_DELAY_MS = 2000;

  /**
   * Warm up all pipelines on startup with retry logic.
   * Loads models in parallel for faster startup.
   */
  static async initialize(): Promise<void> {
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = this.loadAllPipelines();
    return this.initPromise;
  }

  private static async loadAllPipelines(): Promise<void> {
    logger.info('Initializing ML pipelines...');
    const start = Date.now();

    // Load all pipelines in parallel with individual error handling
    const results = await Promise.allSettled([
      this.loadWithRetry('classifier', () => ClassifierPipeline.getInstance()),
      this.loadWithRetry('generator', () => GeneratorPipeline.getInstance()),
      this.loadWithRetry('embedder', () => EmbedderPipeline.getInstance()),
    ]);

    // Check for failures
    const failures = results.filter((r) => r.status === 'rejected');
    if (failures.length > 0) {
      const errorMsg = `${failures.length} pipeline(s) failed to load`;
      this.status.lastError = errorMsg;
      logger.error(errorMsg);
      // Don't throw - allow partial functionality
    }

    this.status.loadTimeMs = Date.now() - start;
    this.initialized = true;
    logger.info(`Pipelines initialized in ${this.status.loadTimeMs}ms`);
  }

  /**
   * Load a single pipeline with retry logic.
   */
  private static async loadWithRetry(
    name: keyof Omit<PipelineStatus, 'lastError' | 'loadTimeMs'>,
    loader: () => Promise<unknown>
  ): Promise<void> {
    this.status[name] = 'loading';

    for (let attempt = 1; attempt <= this.MAX_RETRIES; attempt++) {
      try {
        await loader();
        this.status[name] = 'ready';
        logger.info(`Pipeline '${name}' loaded successfully`);
        return;
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        logger.warn(
          `Pipeline '${name}' load attempt ${attempt}/${this.MAX_RETRIES} failed: ${errorMsg}`
        );

        if (attempt < this.MAX_RETRIES) {
          await this.delay(this.RETRY_DELAY_MS * attempt);
        } else {
          this.status[name] = 'error';
          this.status.lastError = `${name}: ${errorMsg}`;
          throw error;
        }
      }
    }
  }

  private static delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Check if all pipelines are ready.
   */
  static isReady(): boolean {
    return this.initialized;
  }

  /**
   * Check if a specific pipeline is ready.
   */
  static isPipelineReady(
    name: 'classifier' | 'generator' | 'embedder'
  ): boolean {
    return this.status[name] === 'ready';
  }

  /**
   * Get detailed status of all pipelines.
   */
  static getStatus(): PipelineStatus {
    return { ...this.status };
  }

  /**
   * Reset pipelines (useful for testing or recovery).
   */
  static reset(): void {
    this.initialized = false;
    this.initPromise = null;
    this.status = {
      classifier: 'pending',
      generator: 'pending',
      embedder: 'pending',
    };
  }
}

export { ClassifierPipeline, GeneratorPipeline, EmbedderPipeline };
