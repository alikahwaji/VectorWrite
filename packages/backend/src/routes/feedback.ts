import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { GeneratorPipeline } from '../pipelines/generator.js';
import { EmbedderPipeline } from '../pipelines/embedder.js';
import { TOKEN_LIMITS } from '@vectorwrite/shared';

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
}
