import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { ReadabilityAnalyzer } from '../analyzers/readability.js';
import { ClassifierPipeline } from '../pipelines/classifier.js';
import { TOKEN_LIMITS, CHUNKING_CONFIG } from '@vectorwrite/shared';
import { DocumentChunker, type TextChunk } from '../utils/chunking.js';
import { withQueue } from '../utils/queue.js';
import { logger } from '../utils/logger.js';
import { PromptValidator } from '../utils/validation.js';
import {
  detectEnglish,
  getNonEnglishWarning,
} from '../utils/languageDetection.js';
import {
  withGracefulDegradation,
  FALLBACK_VALUES,
} from '../utils/gracefulDegradation.js';
import { readabilityCache } from '../utils/cache.js';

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

/**
 * Aggregate tone results from multiple chunks.
 * Weights by chunk length for more accurate overall tone.
 */
function aggregateToneResults(
  chunkResults: Array<{ chunk: TextChunk; labels: Array<{ label: string; score: number }> }>
): { primary: string; confidence: number; breakdown: Record<string, number> } {
  if (chunkResults.length === 0) {
    return { primary: 'unknown', confidence: 0, breakdown: {} };
  }

  // Weight scores by chunk text length
  const totalLength = chunkResults.reduce((sum, r) => sum + r.chunk.text.length, 0);
  const weightedScores: Record<string, number> = {};

  for (const result of chunkResults) {
    const weight = result.chunk.text.length / totalLength;
    for (const label of result.labels) {
      weightedScores[label.label] = (weightedScores[label.label] || 0) + label.score * weight;
    }
  }

  // Find primary tone
  const entries = Object.entries(weightedScores);
  entries.sort((a, b) => b[1] - a[1]);

  return {
    primary: entries[0]?.[0] || 'unknown',
    confidence: entries[0]?.[1] || 0,
    breakdown: weightedScores,
  };
}

/**
 * Calculate clarity score based on readability metrics.
 * Returns a score from 0-100 where higher is clearer.
 */
function calculateClarityScore(readability: {
  fleschReadingEase: number;
  avgSentenceLength: number;
  passiveVoiceCount: number;
  issues: unknown[];
}): { score: number; level: 'excellent' | 'good' | 'fair' | 'poor'; factors: string[] } {
  let score = 100;
  const factors: string[] = [];

  // Flesch Reading Ease contribution (0-100 scale, higher is easier)
  const readingEaseScore = Math.max(0, Math.min(100, readability.fleschReadingEase));
  score = readingEaseScore * 0.4 + 60 * 0.6; // Weight reading ease at 40%

  // Penalise long sentences
  if (readability.avgSentenceLength > 25) {
    const penalty = Math.min(20, (readability.avgSentenceLength - 25) * 2);
    score -= penalty;
    factors.push('Long sentences reduce clarity');
  }

  // Penalise passive voice
  if (readability.passiveVoiceCount > 2) {
    const penalty = Math.min(15, readability.passiveVoiceCount * 3);
    score -= penalty;
    factors.push('Passive voice detected');
  }

  // Penalise readability issues
  const issueCount = readability.issues.length;
  if (issueCount > 0) {
    const penalty = Math.min(20, issueCount * 4);
    score -= penalty;
    factors.push(`${issueCount} readability issue(s) found`);
  }

  score = Math.max(0, Math.min(100, Math.round(score)));

  let level: 'excellent' | 'good' | 'fair' | 'poor';
  if (score >= 80) level = 'excellent';
  else if (score >= 60) level = 'good';
  else if (score >= 40) level = 'fair';
  else level = 'poor';

  return { score, level, factors };
}

export async function analyzeRoutes(app: FastifyInstance) {
  /**
   * POST /analyse - Analyze text for clarity, tone, reading level, and highlights.
   * Handles long documents via intelligent chunking.
   *
   * ACADEMIC INTEGRITY: This endpoint provides analysis only, no content generation.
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

    const opts = {
      includeReadability: true,
      includeTone: true,
      includeClarity: true,
      includeStructure: true,
      includeHighlights: true,
      ...options,
    };

    // Determine if chunking is needed
    const needsChunking = text.length > CHUNKING_CONFIG.MAX_CHUNK_CHARS;
    const chunks = needsChunking ? DocumentChunker.chunk(text) : null;

    try {
      const result: Record<string, unknown> = {};

      // Track degradation status
      const degradedOperations: string[] = [];

      // Readability analysis (works on full text) - with caching
      if (opts.includeReadability) {
        const cachedReadability = readabilityCache.get(text);
        if (cachedReadability) {
          result.readability = cachedReadability;
        } else {
          const readabilityResult = await withGracefulDegradation(
            () => withQueue('quick', 'readability', () =>
              Promise.resolve(ReadabilityAnalyzer.analyze(text))
            ),
            {
              name: 'readability',
              fallback: FALLBACK_VALUES.readability,
              timeoutMs: 5000,
            }
          );
          result.readability = readabilityResult.data;
          if (readabilityResult.degraded) {
            degradedOperations.push('readability');
          } else {
            readabilityCache.set(text, readabilityResult.data);
          }
        }
      }

      // Clarity score (derived from readability)
      if (opts.includeClarity && result.readability) {
        result.clarity = calculateClarityScore(result.readability as any);
      }

      // Tone classification - use chunking for long texts with graceful degradation
      if (opts.includeTone) {
        const toneResult = await withGracefulDegradation(
          async () => {
            if (needsChunking && chunks) {
              // Analyse multiple chunks and aggregate results
              logger.info(`Analyzing tone across ${chunks.length} chunks`);

              // Limit to first 5 chunks for performance
              const chunksToAnalyse = chunks.slice(0, 5);
              const chunkResults = await Promise.all(
                chunksToAnalyse.map(async (chunk) => {
                  const classification = await ClassifierPipeline.classify(chunk.text);
                  return { chunk, labels: classification.labels };
                })
              );

              return aggregateToneResults(chunkResults);
            } else {
              const classification = await ClassifierPipeline.classify(text);
              return {
                primary: classification.labels[0]?.label || 'unknown',
                confidence: classification.labels[0]?.score || 0,
                breakdown: Object.fromEntries(
                  classification.labels.map((l) => [l.label, l.score])
                ),
              };
            }
          },
          {
            name: 'tone',
            fallback: FALLBACK_VALUES.tone,
            timeoutMs: 15000,
          }
        );
        result.tone = toneResult.data;
        if (toneResult.degraded) {
          degradedOperations.push('tone');
        }
      }

      // Structure analysis
      if (opts.includeStructure) {
        const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
        const paragraphs = text.split(/\n\n+/).filter(Boolean);
        const wordCount = text.split(/\s+/).filter(Boolean).length;

        result.structure = {
          wordCount,
          sentenceCount: sentences.length,
          paragraphCount: paragraphs.length,
          avgSentenceLength: Math.round((wordCount / sentences.length) * 10) / 10,
          avgParagraphLength:
            paragraphs.length > 0
              ? Math.round((sentences.length / paragraphs.length) * 10) / 10
              : 0,
          sentenceVariety: calculateVariety(sentences),
        };
      }

      // Highlights - key issues and suggestions
      if (opts.includeHighlights) {
        const readabilityData = result.readability as any;
        const clarityData = result.clarity as any;
        const highlights: Array<{
          type: string;
          count?: number;
          message: string;
          severity: 'high' | 'medium' | 'low';
        }> = [];

        // Language detection - warn if non-English
        const langDetection = detectEnglish(text);
        const langWarning = getNonEnglishWarning(langDetection);
        if (langWarning) {
          highlights.push({
            type: 'language',
            message: langWarning,
            severity: 'medium',
          });
        }

        // Clarity-based highlight
        if (clarityData && clarityData.level === 'poor') {
          highlights.push({
            type: 'clarity',
            message: `Clarity score is ${clarityData.score}/100. Consider simplifying your writing.`,
            severity: 'high',
          });
        }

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
          wordCount: text.split(/\s+/).filter(Boolean).length,
          chunked: needsChunking,
          chunkCount: chunks?.length ?? 1,
          degraded: degradedOperations.length > 0,
          degradedOperations: degradedOperations.length > 0 ? degradedOperations : undefined,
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
