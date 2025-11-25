import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { ReadabilityAnalyzer } from '../analyzers/readability.js';
import { ClassifierPipeline } from '../pipelines/classifier.js';
import { TOKEN_LIMITS } from '@vectorwrite/shared';

const AnalyzeSchema = z.object({
  text: z.string().min(1).max(TOKEN_LIMITS.INPUT_MAX_CHARS),
  options: z
    .object({
      includeReadability: z.boolean().default(true),
      includeTone: z.boolean().default(true),
      includeStructure: z.boolean().default(true),
    })
    .optional(),
});

export async function analyzeRoutes(app: FastifyInstance) {
  app.post('/analyze', async (request, reply) => {
    const start = Date.now();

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
    const opts = {
      includeReadability: true,
      includeTone: true,
      includeStructure: true,
      ...options,
    };

    const result: Record<string, unknown> = {};

    if (opts.includeReadability) {
      result.readability = ReadabilityAnalyzer.analyze(text);
    }

    if (opts.includeTone) {
      try {
        const classification = await ClassifierPipeline.classify(text);
        result.tone = {
          primary: classification.labels[0]?.label || 'unknown',
          confidence: classification.labels[0]?.score || 0,
          breakdown: Object.fromEntries(
            classification.labels.map((l) => [l.label, l.score])
          ),
        };
      } catch {
        result.tone = { primary: 'unknown', confidence: 0, breakdown: {} };
      }
    }

    if (opts.includeStructure) {
      const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
      const paragraphs = text.split(/\n\n+/).filter(Boolean);
      result.structure = {
        sentenceCount: sentences.length,
        paragraphCount: paragraphs.length,
        avgParagraphLength: sentences.length / paragraphs.length,
        sentenceVariety: calculateVariety(sentences),
      };
    }

    return {
      success: true,
      data: result,
      meta: {
        processingTime: Date.now() - start,
        textLength: text.length,
      },
    };
  });
}

function calculateVariety(sentences: string[]): number {
  if (sentences.length < 2) return 1;
  const lengths = sentences.map((s) => s.split(/\s+/).length);
  const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length;
  const variance =
    lengths.reduce((sum, l) => sum + Math.pow(l - mean, 2), 0) / lengths.length;
  const stdDev = Math.sqrt(variance);
  return Math.min(1, stdDev / mean);
}
