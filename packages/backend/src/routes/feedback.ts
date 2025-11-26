import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { GeneratorPipeline } from '../pipelines/generator.js';
import { EmbedderPipeline } from '../pipelines/embedder.js';
import { TOKEN_LIMITS, GENERATION_CONFIG } from '@vectorwrite/shared';
import { PromptValidator } from '../utils/validation.js';
import { logger } from '../utils/logger.js';

const SentenceFeedbackSchema = z.object({
  sentence: z.string().min(1).max(TOKEN_LIMITS.SENTENCE_MAX_CHARS),
  context: z.string().max(TOKEN_LIMITS.CONTEXT_MAX_CHARS).optional(),
  feedbackType: z.enum(['clarity', 'tone', 'grammar', 'structure']),
});

const CompareSchema = z.object({
  original: z.string().min(1).max(TOKEN_LIMITS.SENTENCE_MAX_CHARS),
  revised: z.string().min(1).max(TOKEN_LIMITS.SENTENCE_MAX_CHARS),
});

export async function feedbackRoutes(app: FastifyInstance) {
  /**
   * POST /rewriteSentence - Rewrite a single sentence with strict guardrails
   * ACADEMIC INTEGRITY: Max 40 tokens, low temperature, blocks long-form prompts
   */
  app.post(
    '/rewriteSentence',
    async (request: FastifyRequest, reply: FastifyReply) => {
      const RewriteSchema = z.object({
        sentence: z.string().min(5).max(TOKEN_LIMITS.SENTENCE_MAX_CHARS),
        focus: z
          .enum(['clarity', 'conciseness', 'tone', 'grammar'])
          .default('clarity'),
      });

      const parsed = RewriteSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: parsed.error.errors[0].message,
          },
        });
      }

      const { sentence, focus } = parsed.data;

      // STRICT VALIDATION: Academic integrity guardrails
      const validation = PromptValidator.validateSentence(sentence);
      if (!validation.valid) {
        return reply.status(400).send({
          success: false,
          error: {
            code: 'BLOCKED_PROMPT',
            message: validation.reason,
          },
        });
      }

      // Ensure input is actually a sentence, not a command
      if (PromptValidator.isInstructional(sentence)) {
        return reply.status(400).send({
          success: false,
          error: {
            code: 'INVALID_INPUT',
            message:
              'Please provide a sentence to improve, not an instruction or command.',
          },
        });
      }

      try {
        // Build rewrite prompt with strict constraints
        const prompts: Record<string, string> = {
          clarity: `Make clearer: ${sentence}`,
          conciseness: `Make more concise: ${sentence}`,
          tone: `Improve tone: ${sentence}`,
          grammar: `Fix grammar: ${sentence}`,
        };

        const rewritten = await GeneratorPipeline.generate(prompts[focus]);

        // Double-check output length (already enforced in pipeline)
        const safeRewrite =
          rewritten.length > TOKEN_LIMITS.OUTPUT_MAX_CHARS
            ? rewritten.slice(0, TOKEN_LIMITS.OUTPUT_MAX_CHARS) + '...'
            : rewritten;

        return {
          success: true,
          data: {
            original: sentence,
            rewritten: safeRewrite,
            focus,
            note: 'This is a suggestion. Always review and revise in your own words.',
          },
          meta: {
            maxTokens: GENERATION_CONFIG.max_new_tokens,
            temperature: GENERATION_CONFIG.temperature,
          },
        };
      } catch (error: any) {
        // Check if it was blocked by validation
        if (error.code === 'BLOCKED_PROMPT') {
          return reply.status(400).send({
            success: false,
            error: {
              code: 'BLOCKED_PROMPT',
              message: error.message,
            },
          });
        }

        logger.error('Rewrite failed:', error);
        return reply.status(500).send({
          success: false,
          error: {
            code: 'PROCESSING_ERROR',
            message: 'Failed to rewrite sentence',
          },
        });
      }
    }
  );

  // Sentence feedback endpoint
  app.post(
    '/feedback/sentence',
    async (request: FastifyRequest, reply: FastifyReply) => {
      const parsed = SentenceFeedbackSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: parsed.error.errors[0].message,
          },
        });
      }

      const { sentence, feedbackType } = parsed.data;

      // Build educational prompt (not a rewrite prompt)
      const prompts: Record<string, string> = {
        clarity: `Explain briefly why this sentence could be clearer: "${sentence}"`,
        tone: `Describe the tone of this sentence in one phrase: "${sentence}"`,
        grammar: `Identify any grammar issue in this sentence: "${sentence}"`,
        structure: `Comment on the structure of this sentence: "${sentence}"`,
      };

      try {
        const explanation = await GeneratorPipeline.generate(prompts[feedbackType]);

        // Enforce output limits
        const safeExplanation =
          explanation.length > TOKEN_LIMITS.OUTPUT_MAX_CHARS
            ? explanation.slice(0, TOKEN_LIMITS.OUTPUT_MAX_CHARS - 3) + '...'
            : explanation;

        return {
          success: true,
          data: {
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
          },
        };
      } catch (error) {
        return reply.status(500).send({
          success: false,
          error: {
            code: 'PROCESSING_ERROR',
            message: 'Failed to generate feedback',
          },
        });
      }
    }
  );

  /**
   * POST /embedding - Generate embeddings for text
   * Returns vector embeddings for semantic similarity and search
   */
  app.post(
    '/embedding',
    async (request: FastifyRequest, reply: FastifyReply) => {
      const EmbeddingSchema = z.object({
        text: z.string().min(1).max(TOKEN_LIMITS.INPUT_MAX_CHARS),
      });

      const parsed = EmbeddingSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: parsed.error.errors[0].message,
          },
        });
      }

      const { text } = parsed.data;

      try {
        const embedding = await EmbedderPipeline.embed(text);

        return {
          success: true,
          data: {
            embedding,
            dimensions: embedding.length,
            textLength: text.length,
          },
        };
      } catch (error) {
        logger.error('Embedding generation failed:', error);
        return reply.status(500).send({
          success: false,
          error: {
            code: 'PROCESSING_ERROR',
            message: 'Failed to generate embedding',
          },
        });
      }
    }
  );

  // Compare sentences endpoint
  app.post(
    '/feedback/compare',
    async (request: FastifyRequest, reply: FastifyReply) => {
      const parsed = CompareSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: parsed.error.errors[0].message,
          },
        });
      }

      const { original, revised } = parsed.data;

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

        return {
          success: true,
          data: {
            similarity: Math.round(similarity * 100) / 100,
            interpretation,
            improvements: [],
          },
        };
      } catch (error) {
        return reply.status(500).send({
          success: false,
          error: {
            code: 'PROCESSING_ERROR',
            message: 'Failed to compare sentences',
          },
        });
      }
    }
  );

  /**
   * POST /embedding/batch - Generate embeddings for multiple texts
   * Useful for batch processing and semantic search indexing
   */
  app.post(
    '/embedding/batch',
    async (request: FastifyRequest, reply: FastifyReply) => {
      const BatchEmbeddingSchema = z.object({
        texts: z
          .array(z.string().min(1).max(TOKEN_LIMITS.INPUT_MAX_CHARS))
          .min(1)
          .max(TOKEN_LIMITS.BATCH_MAX_SENTENCES),
      });

      const parsed = BatchEmbeddingSchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: parsed.error.errors[0].message,
          },
        });
      }

      const { texts } = parsed.data;

      try {
        const embeddings = await EmbedderPipeline.embedBatch(texts);

        return {
          success: true,
          data: {
            embeddings,
            count: embeddings.length,
            dimensions: embeddings[0]?.length ?? 0,
          },
        };
      } catch (error) {
        logger.error('Batch embedding generation failed:', error);
        return reply.status(500).send({
          success: false,
          error: {
            code: 'PROCESSING_ERROR',
            message: 'Failed to generate batch embeddings',
          },
        });
      }
    }
  );
}
