import { pipeline, type Pipeline } from '@xenova/transformers';
import { TOKEN_LIMITS, GENERATION_CONFIG } from '@vectorwrite/shared';

export class GeneratorPipeline {
  private static instance: Pipeline | null = null;
  private static loading: Promise<Pipeline> | null = null;

  static async getInstance(): Promise<Pipeline> {
    if (this.instance) return this.instance;

    if (!this.loading) {
      this.loading = pipeline('text2text-generation', 'Xenova/t5-small', {
        cache_dir: './models',
      });
    }

    this.instance = await this.loading;
    return this.instance;
  }

  /**
   * Generate short feedback/suggestions
   * STRICT: Max 50 tokens output to prevent essay generation
   */
  static async generate(prompt: string): Promise<string> {
    const generator = await this.getInstance();

    // Enforce input token limit
    const truncatedPrompt = this.truncateToTokenLimit(
      prompt,
      TOKEN_LIMITS.INPUT_MAX_CHARS
    );

    const result = await generator(truncatedPrompt, {
      max_new_tokens: GENERATION_CONFIG.max_new_tokens,
      min_length: GENERATION_CONFIG.min_length,
      do_sample: GENERATION_CONFIG.do_sample,
      num_beams: GENERATION_CONFIG.num_beams,
    });

    return (result as any)[0].generated_text;
  }

  private static truncateToTokenLimit(text: string, limit: number): string {
    if (text.length <= limit) return text;
    return text.slice(0, limit);
  }
}
