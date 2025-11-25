import { pipeline, type Pipeline } from '@xenova/transformers';

export class EmbedderPipeline {
  private static instance: Pipeline | null = null;
  private static loading: Promise<Pipeline> | null = null;

  static async getInstance(): Promise<Pipeline> {
    if (this.instance) return this.instance;

    if (!this.loading) {
      this.loading = pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', {
        cache_dir: './models',
      });
    }

    this.instance = await this.loading;
    return this.instance;
  }

  /**
   * Generate embeddings for semantic similarity
   */
  static async embed(text: string): Promise<number[]> {
    const embedder = await this.getInstance();
    const result = await embedder(text, {
      pooling: 'mean',
      normalize: true,
    });
    return Array.from((result as any).data);
  }

  /**
   * Compare semantic similarity between two texts
   */
  static async similarity(text1: string, text2: string): Promise<number> {
    const [emb1, emb2] = await Promise.all([this.embed(text1), this.embed(text2)]);
    return this.cosineSimilarity(emb1, emb2);
  }

  private static cosineSimilarity(a: number[], b: number[]): number {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }
}
