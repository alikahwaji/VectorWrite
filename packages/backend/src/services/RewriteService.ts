import { GeneratorPipeline } from '../pipelines/generator.js';
import { EmbedderPipeline } from '../pipelines/embedder.js';
import { TOKEN_LIMITS, GENERATION_CONFIG } from '@vectorwrite/shared';
import { PromptValidator } from '../utils/validation.js';
import { Result, ok, err, ValidationError, ProcessingError, BlockedPromptError } from '../utils/result.js';

/**
 * Type of rewrite focus.
 */
export type RewriteFocus = 'clarity' | 'conciseness' | 'tone' | 'grammar';

/**
 * Type of sentence feedback.
 */
export type FeedbackType = 'clarity' | 'tone' | 'grammar' | 'structure';

/**
 * Result of sentence rewriting.
 */
export interface RewriteResult {
  original: string;
  rewritten: string;
  focus: RewriteFocus;
  note: string;
  meta: {
    maxTokens: number;
    temperature: number;
  };
}

/**
 * Result of sentence feedback.
 */
export interface FeedbackResult {
  original: string;
  feedbackType: FeedbackType;
  issues: Array<{
    type: string;
    explanation: string;
  }>;
  overallScore: number;
  maxScore: number;
}

/**
 * Result of sentence comparison.
 */
export interface ComparisonResult {
  similarity: number;
  interpretation: string;
  improvements: string[];
}

/**
 * Service responsible for sentence rewriting, feedback, and comparison operations.
 *
 * This service provides AI-powered assistance for improving individual sentences
 * with strict academic integrity guardrails:
 * - Maximum 40-50 output tokens (prevents essay generation)
 * - Blocks instructional/command inputs
 * - Validates sentence structure
 * - Low temperature for consistent, conservative suggestions
 *
 * @example
 * ```typescript
 * const service = new RewriteService();
 * const result = await service.rewriteSentence(
 *   "The experiment was conducted by the team.",
 *   "clarity"
 * );
 *
 * if (result.success) {
 *   console.log(result.data.rewritten);
 * }
 * ```
 */
export class RewriteService {
  /**
   * Rewrite prompts for each focus type.
   */
  private readonly rewritePrompts: Record<RewriteFocus, (sentence: string) => string> = {
    clarity: (s) => `Make clearer: ${s}`,
    conciseness: (s) => `Make more concise: ${s}`,
    tone: (s) => `Improve tone: ${s}`,
    grammar: (s) => `Fix grammar: ${s}`,
  };

  /**
   * Feedback prompts for each feedback type.
   */
  private readonly feedbackPrompts: Record<FeedbackType, (sentence: string) => string> = {
    clarity: (s) => `Explain briefly why this sentence could be clearer: "${s}"`,
    tone: (s) => `Describe the tone of this sentence in one phrase: "${s}"`,
    grammar: (s) => `Identify any grammar issue in this sentence: "${s}"`,
    structure: (s) => `Comment on the structure of this sentence: "${s}"`,
  };

  /**
   * Rewrites a sentence with the specified focus.
   *
   * @param sentence - Sentence to rewrite
   * @param focus - Type of improvement to focus on
   * @returns Result containing rewritten sentence or error
   *
   * @remarks
   * Academic integrity protections:
   * - Validates sentence structure (not commands/instructions)
   * - Checks for blocked patterns
   * - Enforces output length limits
   * - Provides disclaimer about reviewing suggestions
   */
  async rewriteSentence(
    sentence: string,
    focus: RewriteFocus
  ): Promise<Result<RewriteResult, ValidationError | ProcessingError | BlockedPromptError>> {
    // Validate sentence structure
    const validation = PromptValidator.validateSentence(sentence);
    if (!validation.valid) {
      return err(new BlockedPromptError(validation.reason || 'Invalid sentence'));
    }

    // Ensure input is a sentence, not a command
    if (PromptValidator.isInstructional(sentence)) {
      return err(
        new ValidationError(
          'Please provide a sentence to improve, not an instruction or command.'
        )
      );
    }

    try {
      // Generate rewrite
      const prompt = this.rewritePrompts[focus](sentence);
      const rewritten = await GeneratorPipeline.generate(prompt);

      // Enforce output length limit
      const safeRewrite =
        rewritten.length > TOKEN_LIMITS.OUTPUT_MAX_CHARS
          ? rewritten.slice(0, TOKEN_LIMITS.OUTPUT_MAX_CHARS) + '...'
          : rewritten;

      return ok({
        original: sentence,
        rewritten: safeRewrite,
        focus,
        note: 'This is a suggestion. Always review and revise in your own words.',
        meta: {
          maxTokens: GENERATION_CONFIG.max_new_tokens,
          temperature: GENERATION_CONFIG.temperature,
        },
      });
    } catch (error: any) {
      // Check if blocked by validation
      if (error.code === 'BLOCKED_PROMPT') {
        return err(new BlockedPromptError(error.message));
      }

      return err(
        new ProcessingError(
          'Failed to rewrite sentence',
          error instanceof Error ? error : undefined
        )
      );
    }
  }

  /**
   * Provides educational feedback about a sentence.
   *
   * @param sentence - Sentence to analyze
   * @param feedbackType - Type of feedback to provide
   * @returns Result containing feedback or error
   *
   * @remarks
   * This endpoint provides explanation and education, not rewrites.
   * Helps users understand issues rather than providing direct solutions.
   */
  async provideFeedback(
    sentence: string,
    feedbackType: FeedbackType
  ): Promise<Result<FeedbackResult, ProcessingError>> {
    try {
      const prompt = this.feedbackPrompts[feedbackType](sentence);
      const explanation = await GeneratorPipeline.generate(prompt);

      // Enforce output limits
      const safeExplanation =
        explanation.length > TOKEN_LIMITS.OUTPUT_MAX_CHARS
          ? explanation.slice(0, TOKEN_LIMITS.OUTPUT_MAX_CHARS - 3) + '...'
          : explanation;

      return ok({
        original: sentence,
        feedbackType,
        issues: [
          {
            type: feedbackType,
            explanation: safeExplanation,
          },
        ],
        overallScore: 7,
        maxScore: 10,
      });
    } catch (error) {
      return err(
        new ProcessingError(
          'Failed to generate feedback',
          error instanceof Error ? error : undefined
        )
      );
    }
  }

  /**
   * Compares two sentences using semantic similarity.
   *
   * @param original - Original sentence
   * @param revised - Revised sentence
   * @returns Result containing similarity score and interpretation
   *
   * @remarks
   * Useful for helping students understand if their revision maintains
   * the original meaning while making appropriate changes.
   */
  async compareSentences(
    original: string,
    revised: string
  ): Promise<Result<ComparisonResult, ProcessingError>> {
    try {
      const similarity = await EmbedderPipeline.similarity(original, revised);

      let interpretation: string;
      if (similarity > 0.9) {
        interpretation = 'Your revision is very similar to the original.';
      } else if (similarity > 0.7) {
        interpretation =
          'Your revision maintains the core meaning while making changes.';
      } else if (similarity > 0.5) {
        interpretation =
          'Your revision significantly changes the sentence while keeping some meaning.';
      } else {
        interpretation =
          'Your revision substantially changes the meaning of the original.';
      }

      return ok({
        similarity: Math.round(similarity * 100) / 100,
        interpretation,
        improvements: [],
      });
    } catch (error) {
      return err(
        new ProcessingError(
          'Failed to compare sentences',
          error instanceof Error ? error : undefined
        )
      );
    }
  }

  /**
   * Generates embeddings for a single text.
   *
   * @param text - Text to embed
   * @returns Result containing embedding vector
   */
  async generateEmbedding(
    text: string
  ): Promise<Result<{ embedding: number[]; dimensions: number; textLength: number }, ProcessingError>> {
    try {
      const embedding = await EmbedderPipeline.embed(text);

      return ok({
        embedding,
        dimensions: embedding.length,
        textLength: text.length,
      });
    } catch (error) {
      return err(
        new ProcessingError(
          'Failed to generate embedding',
          error instanceof Error ? error : undefined
        )
      );
    }
  }

  /**
   * Generates embeddings for multiple texts in batch.
   *
   * @param texts - Array of texts to embed
   * @returns Result containing array of embeddings
   */
  async generateBatchEmbeddings(
    texts: string[]
  ): Promise<Result<{ embeddings: number[][]; count: number; dimensions: number }, ProcessingError>> {
    try {
      const embeddings = await EmbedderPipeline.embedBatch(texts);

      return ok({
        embeddings,
        count: embeddings.length,
        dimensions: embeddings[0]?.length ?? 0,
      });
    } catch (error) {
      return err(
        new ProcessingError(
          'Failed to generate batch embeddings',
          error instanceof Error ? error : undefined
        )
      );
    }
  }
}
