import { pipeline, type Pipeline } from '@xenova/transformers';
import { withQueue } from '../utils/queue.js';
import { logger } from '../utils/logger.js';
import { embeddingCache } from '../utils/cache.js';

export class EmbedderPipeline {
  private static instance: Pipeline | null = null;
  private static loading: Promise<Pipeline> | null = null;

  static async getInstance(): Promise<Pipeline> {
    if (this.instance) return this.instance;

    if (!this.loading) {
      logger.info('Loading feature extraction model (MiniLM)...');
      this.loading = pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', {
        cache_dir: './models',
      });
    }

    this.instance = await this.loading;
    logger.info('Feature extraction model loaded');
    return this.instance;
  }

  /**
   * Generate embeddings for semantic similarity
   * Uses async queue for CPU management and caching for performance
   */
  static async embed(text: string): Promise<number[]> {
    // Check cache first
    const cached = embeddingCache.get(text);
    if (cached) {
      return cached;
    }

    return withQueue('analysis', 'embed', async () => {
      // Double-check cache after waiting in queue
      const cachedAfterQueue = embeddingCache.get(text);
      if (cachedAfterQueue) {
        return cachedAfterQueue;
      }

      try {
        const embedder = await this.getInstance();
        const result = await embedder(text, {
          pooling: 'mean',
          normalize: true,
        });
        const embedding = Array.from((result as any).data) as number[];
        
        // Cache the result
        embeddingCache.set(text, embedding);
        
        return embedding;
      } catch (error) {
        logger.error('Embedding generation failed:', error);
        throw new Error('Failed to generate embedding');
      }
    });
  }

  /**
   * Generate embeddings for multiple texts in batch.
   * More efficient than calling embed() multiple times.
   */
  static async embedBatch(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) return [];

    return withQueue('analysis', 'embedBatch', async () => {
      try {
        const embedder = await this.getInstance();
        const results: number[][] = [];

        // Process in smaller batches to avoid memory issues
        const batchSize = 10;
        for (let i = 0; i < texts.length; i += batchSize) {
          const batch = texts.slice(i, i + batchSize);
          const batchResults = await Promise.all(
            batch.map(async (text) => {
              const result = await embedder(text, {
                pooling: 'mean',
                normalize: true,
              });
              return Array.from((result as any).data) as number[];
            })
          );
          results.push(...batchResults);
        }

        return results;
      } catch (error) {
        logger.error('Batch embedding generation failed:', error);
        throw new Error('Failed to generate batch embeddings');
      }
    });
  }

  /**
   * Compare semantic similarity between two texts.
   */
  static async similarity(text1: string, text2: string): Promise<number> {
    // Run embeddings in parallel (queue will manage concurrency)
    const [emb1, emb2] = await Promise.all([
      this.embed(text1),
      this.embed(text2),
    ]);
    return this.cosineSimilarity(emb1, emb2);
  }

  /**
   * Calculate cosine similarity between two vectors.
   * Returns 0 if either vector is zero (prevents NaN).
   */
  private static cosineSimilarity(a: number[], b: number[]): number {
    // Guard against mismatched lengths
    if (a.length !== b.length || a.length === 0) {
      logger.warn('Cosine similarity called with invalid vectors', {
        aLength: a.length,
        bLength: b.length,
      });
      return 0;
    }

    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    
    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }

    // Prevent division by zero / NaN
    const denominator = Math.sqrt(normA) * Math.sqrt(normB);
    if (denominator === 0 || !Number.isFinite(denominator)) {
      return 0;
    }

    const similarity = dotProduct / denominator;
    
    // Clamp to [-1, 1] to handle floating point errors
    return Math.max(-1, Math.min(1, similarity));
  }
}
