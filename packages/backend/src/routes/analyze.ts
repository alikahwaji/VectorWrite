import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { ReadabilityAnalyzer } from '../analyzers/readability.js';
import { ClassifierPipeline } from '../pipelines/classifier.js';
import { TOKEN_LIMITS, CHUNKING_CONFIG } from '@vectorwrite/shared';
import { DocumentChunker } from '../utils/chunking.js';
import { withQueue } from '../utils/queue.js';
import { logger } from '../utils/logger.js';

const AnalyzeSchema = z.object({
  text: z.string().min(1).max(TOKEN_LIMITS.INPUT_MAX_CHARS * 2), // Allow longer for chunking
  options: z
    .object({
      includeReadability: z.boolean().default(true),
      includeTone: z.boolean().default(true),
      includeStructure: z.boolean().default(true),
      includeHighlights: z.boolean().default(true),
    })
    .optional(),
});

export async function analyzeRoutes(app: FastifyInstance) {
  /**
   * POST /analyse - Analyze text for clarity, tone, reading level, and highlights
   * Handles long documents via chunking
   */
  app.post('/analyse', async (request, reply) => {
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
      includeHighlights: true,
      ...options,
    };

    try {
      const result: Record<string, unknown> = {};

      // Readability analysis (works on full text)
      if (opts.includeReadability) {
        result.readability = await withQueue('quick', 'readability', () =>
          Promise.resolve(ReadabilityAnalyzer.analyze(text))
        );
      }

      // Tone classification - use chunking for long texts
      if (opts.includeTone) {
        try {
          let toneResult;

          if (text.length > CHUNKING_CONFIG.MAX_CHUNK_CHARS) {
            // Analyze first chunk for overall tone
            const chunks = DocumentChunker.chunk(text);
            logger.info(`Analyzing tone for ${chunks.length} chunks`);
            const classification = await ClassifierPipeline.classify(
              chunks[0].text
            );
            toneResult = classification;
          } else {
            toneResult = await ClassifierPipeline.classify(text);
          }

          result.tone = {
            primary: toneResult.labels[0]?.label || 'unknown',
            confidence: toneResult.labels[0]?.score || 0,
            breakdown: Object.fromEntries(
              toneResult.labels.map((l) => [l.label, l.score])
            ),
          };
        } catch (error) {
          logger.error('Tone analysis failed:', error);
          result.tone = { primary: 'unknown', confidence: 0, breakdown: {} };
        }
      }

      // Structure analysis
      if (opts.includeStructure) {
        const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
        const paragraphs = text.split(/\n\n+/).filter(Boolean);
        result.structure = {
          sentenceCount: sentences.length,
          paragraphCount: paragraphs.length,
          avgParagraphLength:
            paragraphs.length > 0 ? sentences.length / paragraphs.length : 0,
          sentenceVariety: calculateVariety(sentences),
        };
      }

      // Highlights - key issues and suggestions
      if (opts.includeHighlights) {
        const readabilityData = result.readability as any;
        const highlights = [];

        if (readabilityData?.issues && readabilityData.issues.length > 0) {
          highlights.push({
            type: 'readability',
            count: readabilityData.issues.length,
            message: `Found ${readabilityData.issues.length} readability issue(s)`,
            severity: readabilityData.issues.length > 5 ? 'high' : 'medium',
          });
        }

        if (readabilityData?.fleschKincaid > 12) {
          highlights.push({
            type: 'complexity',
            message:
              'Writing is college-level. Consider simplifying for broader audience.',
            severity: 'medium',
          });
        }

        if (readabilityData?.passiveVoiceCount > 2) {
          highlights.push({
            type: 'passive_voice',
            count: readabilityData.passiveVoiceCount,
            message: `${readabilityData.passiveVoiceCount} sentence(s) use passive voice`,
            severity: 'low',
          });
        }

        result.highlights = highlights;
      }

      return {
        success: true,
        data: result,
        meta: {
          processingTime: Date.now() - start,
          textLength: text.length,
          chunked: text.length > CHUNKING_CONFIG.MAX_CHUNK_CHARS,
        },
      };
    } catch (error) {
      logger.error('Analysis failed:', error);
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

function calculateVariety(sentences: string[]): number {
  if (sentences.length < 2) return 1;
  const lengths = sentences.map((s) => s.split(/\s+/).length);
  const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length;
  const variance =
    lengths.reduce((sum, l) => sum + Math.pow(l - mean, 2), 0) / lengths.length;
  const stdDev = Math.sqrt(variance);
  return Math.min(1, stdDev / mean);
}
