import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { TOKEN_LIMITS } from '@vectorwrite/shared';
import { logger } from '../utils/logger.js';
import { RewriteService } from '../services/RewriteService.js';

const RewriteSchema = z.object({
  sentence: z.string().min(5).max(TOKEN_LIMITS.SENTENCE_MAX_CHARS),
  focus: z.enum(['clarity', 'conciseness', 'tone', 'grammar']).default('clarity'),
});

const SentenceFeedbackSchema = z.object({
  sentence: z.string().min(1).max(TOKEN_LIMITS.SENTENCE_MAX_CHARS),
  context: z.string().max(TOKEN_LIMITS.CONTEXT_MAX_CHARS).optional(),
  feedbackType: z.enum(['clarity', 'tone', 'grammar', 'structure']),
});

const CompareSchema = z.object({
  original: z.string().min(1).max(TOKEN_LIMITS.SENTENCE_MAX_CHARS),
  revised: z.string().min(1).max(TOKEN_LIMITS.SENTENCE_MAX_CHARS),
});

const EmbeddingSchema = z.object({
  text: z.string().min(1).max(TOKEN_LIMITS.INPUT_MAX_CHARS),
});

const BatchEmbeddingSchema = z.object({
  texts: z
    .array(z.string().min(1).max(TOKEN_LIMITS.INPUT_MAX_CHARS))
    .min(1)
    .max(TOKEN_LIMITS.BATCH_MAX_SENTENCES),
});

export async function feedbackRoutes(app: FastifyInstance) {
  const rewriteService = new RewriteService();

  /**
   * POST /rewriteSentence - Rewrite a single sentence with strict guardrails
   * ACADEMIC INTEGRITY: Max 40 tokens, low temperature, blocks long-form prompts
   */
  app.post(
    '/rewriteSentence',
    async (request: FastifyRequest, reply: FastifyReply) => {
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

      // Use service to rewrite
      const result = await rewriteService.rewriteSentence(sentence, focus);

      if (result.success) {
        return {
          success: true,
          data: result.data,
        };
      } else {
        // Determine error code based on error type
        const errorCode =
          result.error.name === 'BlockedPromptError'
            ? 'BLOCKED_PROMPT'
            : result.error.name === 'ValidationError'
            ? 'INVALID_INPUT'
            : 'PROCESSING_ERROR';

        const statusCode =
          errorCode === 'PROCESSING_ERROR' ? 500 : 400;

        return reply.status(statusCode).send({
          success: false,
          error: {
            code: errorCode,
            message: result.error.message,
          },
        });
      }
    }
  );

  /**
   * POST /feedback/sentence - Get educational feedback about a sentence
   */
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

      // Use service to provide feedback
      const result = await rewriteService.provideFeedback(
        sentence,
        feedbackType
      );

      if (result.success) {
        return {
          success: true,
          data: result.data,
        };
      } else {
        return reply.status(500).send({
          success: false,
          error: {
            code: 'PROCESSING_ERROR',
            message: result.error.message,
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

      // Use service to generate embedding
      const result = await rewriteService.generateEmbedding(text);

      if (result.success) {
        return {
          success: true,
          data: result.data,
        };
      } else {
        logger.error('Embedding generation failed:', result.error);
        return reply.status(500).send({
          success: false,
          error: {
            code: 'PROCESSING_ERROR',
            message: result.error.message,
          },
        });
      }
    }
  );

  /**
   * POST /feedback/compare - Compare two sentences for semantic similarity
   */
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

      // Use service to compare sentences
      const result = await rewriteService.compareSentences(original, revised);

      if (result.success) {
        return {
          success: true,
          data: result.data,
        };
      } else {
        return reply.status(500).send({
          success: false,
          error: {
            code: 'PROCESSING_ERROR',
            message: result.error.message,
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

      // Use service to generate batch embeddings
      const result = await rewriteService.generateBatchEmbeddings(texts);

      if (result.success) {
        return {
          success: true,
          data: result.data,
        };
      } else {
        logger.error('Batch embedding generation failed:', result.error);
        return reply.status(500).send({
          success: false,
          error: {
            code: 'PROCESSING_ERROR',
            message: result.error.message,
          },
        });
      }
    }
  );
}
