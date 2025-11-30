import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { TOKEN_LIMITS } from '@vectorwrite/shared';
import { logger } from '../utils/logger.js';
import { PromptValidator } from '../utils/validation.js';
import { AnalysisService } from '../services/AnalysisService.js';

const AnalyzeSchema = z.object({
  text: z.string().min(1).max(TOKEN_LIMITS.INPUT_MAX_CHARS * 4), // Allow longer for chunking
  options: z
    .object({
      includeReadability: z.boolean().default(true),
      includeTone: z.boolean().default(true),
      includeClarity: z.boolean().default(true),
      includeStructure: z.boolean().default(true),
      includeHighlights: z.boolean().default(true),
    })
    .optional(),
});

export async function analyzeRoutes(app: FastifyInstance) {
  const analysisService = new AnalysisService();

  /**
   * POST /analyse - Analyze text for clarity, tone, reading level, and highlights.
   * Handles long documents via intelligent chunking.
   *
   * ACADEMIC INTEGRITY: This endpoint provides analysis only, no content generation.
   */
  app.post('/analyse', async (request, reply) => {
    // Validate request schema
    const parsed = AnalyzeSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: parsed.error.errors[0].message,
        },
      });
    }

    const { text, options } = parsed.data;

    // Validate minimum word count
    const wordCountValidation = PromptValidator.validateWordCount(text);
    if (!wordCountValidation.valid) {
      return reply.status(400).send({
        success: false,
        error: {
          code: 'INSUFFICIENT_WORDS',
          message: wordCountValidation.reason,
        },
      });
    }

    // Perform analysis using service layer
    const result = await analysisService.analyze(text, options);

    // Handle result or error
    if (result.success) {
      return {
        success: true,
        data: result.data.data,
        meta: result.data.meta,
      };
    } else {
      logger.error('Analysis failed:', result.error);
      return reply.status(500).send({
        success: false,
        error: {
          code: 'ANALYSIS_ERROR',
          message: 'Failed to analyze text',
        },
      });
    }
  });
}
