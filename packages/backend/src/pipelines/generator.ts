import { pipeline, type Pipeline } from '@xenova/transformers';
import { TOKEN_LIMITS, GENERATION_CONFIG } from '@vectorwrite/shared';
import { withQueue } from '../utils/queue.js';
import { logger } from '../utils/logger.js';
import { PromptValidator, validateOrThrow } from '../utils/validation.js';

export class GeneratorPipeline {
  private static instance: Pipeline | null = null;
  private static loading: Promise<Pipeline> | null = null;

  static async getInstance(): Promise<Pipeline> {
    if (this.instance) return this.instance;

    if (!this.loading) {
      logger.info('Loading text generation model (T5-small)...');
      this.loading = pipeline('text2text-generation', 'Xenova/t5-small', {
        cache_dir: './models',
      });
    }

    this.instance = await this.loading;
    logger.info('Text generation model loaded');
    return this.instance;
  }

  /**
   * Generate short feedback/suggestions
   * STRICT: Max 40 tokens output, low temperature, academic integrity guardrails
   */
  static async generate(prompt: string): Promise<string> {
    // Validate prompt doesn't violate academic integrity
    const validation = PromptValidator.validatePrompt(prompt);
    validateOrThrow(validation, 'BLOCKED_PROMPT');

    return withQueue('ml', 'generate', async () => {
      try {
        const generator = await this.getInstance();

        // Enforce input token limit
        const truncatedPrompt = this.truncateToTokenLimit(
          prompt,
          TOKEN_LIMITS.INPUT_MAX_CHARS
        );

        const result = await generator(truncatedPrompt, {
          max_new_tokens: GENERATION_CONFIG.max_new_tokens,
          min_length: GENERATION_CONFIG.min_length,
          temperature: GENERATION_CONFIG.temperature,
          do_sample: GENERATION_CONFIG.do_sample,
          top_k: GENERATION_CONFIG.top_k,
          top_p: GENERATION_CONFIG.top_p,
          num_beams: GENERATION_CONFIG.num_beams,
          repetition_penalty: GENERATION_CONFIG.repetition_penalty,
          no_repeat_ngram_size: GENERATION_CONFIG.no_repeat_ngram_size,
        });

        const generated = (result as any)[0].generated_text;

        // Enforce output length limit
        return this.truncateToTokenLimit(
          generated,
          TOKEN_LIMITS.OUTPUT_MAX_CHARS
        );
      } catch (error) {
        logger.error('Generation failed:', error);
        throw new Error('Failed to generate text');
      }
    });
  }

  private static truncateToTokenLimit(text: string, limit: number): string {
    if (text.length <= limit) return text;
    return text.slice(0, limit) + '...';
  }
}
