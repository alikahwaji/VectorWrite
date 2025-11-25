import { pipeline, type Pipeline } from '@xenova/transformers';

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
      this.loading = pipeline(
        'text-classification',
        'Xenova/distilbert-base-uncased-finetuned-sst-2-english',
        { cache_dir: './models' }
      );
    }

    this.instance = await this.loading;
    return this.instance;
  }

  static async classify(text: string): Promise<ClassificationResult> {
    const classifier = await this.getInstance();
    const result = await classifier(text, { topk: 3 });

    return {
      labels: (result as any[]).map((r) => ({
        label: r.label,
        score: r.score,
      })),
    };
  }
}
