import { pipeline, type Pipeline } from '@xenova/transformers';
import { withQueue } from '../utils/queue.js';
import { logger } from '../utils/logger.js';

interface ClassificationLabel {
  label: string;
  score: number;
}

export interface ClassificationResult {
  labels: ClassificationLabel[];
}

export class ClassifierPipeline {
  private static instance: Pipeline | null = null;
  private static loading: Promise<Pipeline> | null = null;

  static async getInstance(): Promise<Pipeline> {
    if (this.instance) return this.instance;

    if (!this.loading) {
      logger.info('Loading text classification model...');
      this.loading = pipeline(
        'text-classification',
        'Xenova/distilbert-base-uncased-finetuned-sst-2-english',
        { cache_dir: './models' }
      );
    }

    this.instance = await this.loading;
    logger.info('Text classification model loaded');
    return this.instance;
  }

  /**
   * Classify text with async queue management
   * Prevents CPU overload by queuing requests
   */
  static async classify(text: string): Promise<ClassificationResult> {
    return withQueue('ml', 'classify', async () => {
      try {
        const classifier = await this.getInstance();
        const result = await classifier(text, { topk: 3 });

        return {
          labels: (result as any[]).map((r) => ({
            label: r.label,
            score: r.score,
          })),
        };
      } catch (error) {
        logger.error('Classification failed:', error);
        throw new Error('Failed to classify text');
      }
    });
  }
}
