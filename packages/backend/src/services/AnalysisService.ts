import { ReadabilityAnalyzer } from '../analyzers/readability.js';
import { ClassifierPipeline } from '../pipelines/classifier.js';
import { CHUNKING_CONFIG } from '@vectorwrite/shared';
import { DocumentChunker, type TextChunk } from '../utils/chunking.js';
import { withQueue } from '../utils/queue.js';
import { logger } from '../utils/logger.js';
import {
  withGracefulDegradation,
  FALLBACK_VALUES,
} from '../utils/gracefulDegradation.js';
import { readabilityCache } from '../utils/cache.js';
import { ToneAggregator, type ToneResult } from './ToneAggregator.js';
import { ClarityCalculator, type ClarityScore } from './ClarityCalculator.js';
import {
  detectEnglish,
  getNonEnglishWarning,
} from '../utils/languageDetection.js';
import { Result, ok, err, AnalysisError, ValidationError } from '../utils/result.js';
import { PromptValidator } from '../utils/validation.js';

/**
 * Options for text analysis.
 */
export interface AnalysisOptions {
  /** Include readability metrics (Flesch-Kincaid, etc.) */
  includeReadability?: boolean;
  /** Include tone classification */
  includeTone?: boolean;
  /** Include clarity score */
  includeClarity?: boolean;
  /** Include document structure analysis */
  includeStructure?: boolean;
  /** Include highlights and warnings */
  includeHighlights?: boolean;
}

/**
 * Structure analysis result.
 */
export interface StructureAnalysis {
  wordCount: number;
  sentenceCount: number;
  paragraphCount: number;
  avgSentenceLength: number;
  avgParagraphLength: number;
  sentenceVariety: number;
}

/**
 * Highlight/warning for user attention.
 */
export interface Highlight {
  type: string;
  count?: number;
  message: string;
  severity: 'high' | 'medium' | 'low';
}

/**
 * Complete analysis result.
 */
export interface AnalysisResult {
  readability?: any;
  clarity?: ClarityScore;
  tone?: ToneResult;
  structure?: StructureAnalysis;
  highlights?: Highlight[];
}

/**
 * Metadata about the analysis execution.
 */
export interface AnalysisMeta {
  processingTime: number;
  textLength: number;
  wordCount: number;
  chunked: boolean;
  chunkCount: number;
  degraded: boolean;
  degradedOperations?: string[];
}

/**
 * Service responsible for orchestrating text analysis operations.
 *
 * This service acts as a facade over multiple analysis components:
 * - Readability analysis (Flesch-Kincaid, passive voice, etc.)
 * - Tone classification (ML-based sentiment)
 * - Clarity scoring (composite metric)
 * - Structure analysis (word count, sentence patterns)
 * - Highlights generation (warnings and suggestions)
 *
 * @example
 * ```typescript
 * const service = new AnalysisService();
 * const result = await service.analyze(text, {
 *   includeReadability: true,
 *   includeTone: true,
 *   includeClarity: true
 * });
 *
 * if (result.success) {
 *   console.log(result.data.clarity.score);
 * } else {
 *   console.error(result.error.message);
 * }
 * ```
 */
export class AnalysisService {
  private toneAggregator: ToneAggregator;
  private clarityCalculator: ClarityCalculator;

  constructor() {
    this.toneAggregator = new ToneAggregator();
    this.clarityCalculator = new ClarityCalculator();
  }

  /**
   * Analyzes text with the specified options.
   *
   * @param text - Text to analyze
   * @param options - Analysis options
   * @returns Result containing analysis data and metadata, or error
   */
  async analyze(
    text: string,
    options: AnalysisOptions = {}
  ): Promise<
    Result<{ data: AnalysisResult; meta: AnalysisMeta }, AnalysisError>
  > {
    const startTime = Date.now();

    // Default options
    const opts: Required<AnalysisOptions> = {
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
      const result: AnalysisResult = {};
      const degradedOperations: string[] = [];

      // Readability analysis
      if (opts.includeReadability) {
        const readabilityResult = await this.analyzeReadability(text);
        if (readabilityResult.success) {
          result.readability = readabilityResult.data.result;
          if (readabilityResult.data.degraded) {
            degradedOperations.push('readability');
          }
        } else {
          logger.error('Readability analysis failed:', readabilityResult.error);
        }
      }

      // Clarity score (derived from readability)
      if (opts.includeClarity && result.readability) {
        result.clarity = this.clarityCalculator.calculate(result.readability);
      }

      // Tone classification
      if (opts.includeTone) {
        const toneResult = await this.analyzeTone(text, needsChunking, chunks);
        if (toneResult.success) {
          result.tone = toneResult.data.result;
          if (toneResult.data.degraded) {
            degradedOperations.push('tone');
          }
        } else {
          logger.error('Tone analysis failed:', toneResult.error);
        }
      }

      // Structure analysis
      if (opts.includeStructure) {
        result.structure = this.analyzeStructure(text);
      }

      // Highlights
      if (opts.includeHighlights) {
        result.highlights = this.generateHighlights(text, result);
      }

      const meta: AnalysisMeta = {
        processingTime: Date.now() - startTime,
        textLength: text.length,
        wordCount: text.split(/\s+/).filter(Boolean).length,
        chunked: needsChunking,
        chunkCount: chunks?.length ?? 1,
        degraded: degradedOperations.length > 0,
        degradedOperations:
          degradedOperations.length > 0 ? degradedOperations : undefined,
      };

      return ok({ data: result, meta });
    } catch (error) {
      return err(
        new AnalysisError(
          'Failed to analyze text',
          error instanceof Error ? error : undefined
        )
      );
    }
  }

  /**
   * Analyzes text readability with caching.
   *
   * @param text - Text to analyze
   * @returns Result containing readability data or error
   */
  private async analyzeReadability(
    text: string
  ): Promise<Result<{ result: any; degraded: boolean }, AnalysisError>> {
    try {
      // Check cache first
      const cached = readabilityCache.get(text);
      if (cached) {
        return ok({ result: cached, degraded: false });
      }

      // Perform analysis with graceful degradation
      const result = await withGracefulDegradation(
        () =>
          withQueue('quick', 'readability', () =>
            Promise.resolve(ReadabilityAnalyzer.analyze(text))
          ),
        {
          name: 'readability',
          fallback: FALLBACK_VALUES.readability,
          timeoutMs: 5000,
        }
      );

      // Cache successful results
      if (!result.degraded) {
        readabilityCache.set(text, result.data);
      }

      return ok({ result: result.data, degraded: result.degraded });
    } catch (error) {
      return err(
        new AnalysisError(
          'Readability analysis failed',
          error instanceof Error ? error : undefined
        )
      );
    }
  }

  /**
   * Analyzes text tone, with chunking support for long documents.
   *
   * @param text - Text to analyze
   * @param needsChunking - Whether chunking is required
   * @param chunks - Pre-computed chunks (if any)
   * @returns Result containing tone data or error
   */
  private async analyzeTone(
    text: string,
    needsChunking: boolean,
    chunks: TextChunk[] | null
  ): Promise<Result<{ result: ToneResult; degraded: boolean }, AnalysisError>> {
    try {
      const result = await withGracefulDegradation(
        async () => {
          if (needsChunking && chunks) {
            // Analyze multiple chunks and aggregate
            logger.info(`Analyzing tone across ${chunks.length} chunks`);

            // Limit to first 5 chunks for performance
            const chunksToAnalyze = chunks.slice(0, 5);
            const chunkResults = await Promise.all(
              chunksToAnalyze.map(async (chunk) => {
                const classification = await ClassifierPipeline.classify(
                  chunk.text
                );
                return { chunk, labels: classification.labels };
              })
            );

            return this.toneAggregator.aggregate(chunkResults);
          } else {
            // Single chunk analysis
            const classification = await ClassifierPipeline.classify(text);
            return this.toneAggregator.fromSingleClassification(
              classification.labels
            );
          }
        },
        {
          name: 'tone',
          fallback: FALLBACK_VALUES.tone,
          timeoutMs: 15000,
        }
      );

      return ok({ result: result.data, degraded: result.degraded });
    } catch (error) {
      return err(
        new AnalysisError(
          'Tone analysis failed',
          error instanceof Error ? error : undefined
        )
      );
    }
  }

  /**
   * Analyzes document structure (word count, sentences, paragraphs).
   *
   * @param text - Text to analyze
   * @returns Structure analysis result
   */
  private analyzeStructure(text: string): StructureAnalysis {
    const sentences = text.match(/[^.!?]+[.!?]+/g) || [text];
    const paragraphs = text.split(/\n\n+/).filter(Boolean);
    const wordCount = text.split(/\s+/).filter(Boolean).length;

    return {
      wordCount,
      sentenceCount: sentences.length,
      paragraphCount: paragraphs.length,
      avgSentenceLength: Math.round((wordCount / sentences.length) * 10) / 10,
      avgParagraphLength:
        paragraphs.length > 0
          ? Math.round((sentences.length / paragraphs.length) * 10) / 10
          : 0,
      sentenceVariety: this.calculateSentenceVariety(sentences),
    };
  }

  /**
   * Calculates sentence variety using standard deviation of sentence lengths.
   *
   * @param sentences - Array of sentences
   * @returns Variety score (0-1, higher is more varied)
   */
  private calculateSentenceVariety(sentences: string[]): number {
    if (sentences.length < 2) return 1;

    const lengths = sentences.map((s) => s.split(/\s+/).length);
    const mean = lengths.reduce((a, b) => a + b, 0) / lengths.length;
    const variance =
      lengths.reduce((sum, l) => sum + Math.pow(l - mean, 2), 0) /
      lengths.length;
    const stdDev = Math.sqrt(variance);

    return Math.min(1, stdDev / mean);
  }

  /**
   * Generates highlights and warnings based on analysis results.
   *
   * @param text - Original text
   * @param result - Analysis result
   * @returns Array of highlights
   */
  private generateHighlights(
    text: string,
    result: AnalysisResult
  ): Highlight[] {
    const highlights: Highlight[] = [];

    // Language detection warning
    const langDetection = detectEnglish(text);
    const langWarning = getNonEnglishWarning(langDetection);
    if (langWarning) {
      highlights.push({
        type: 'language',
        message: langWarning,
        severity: 'medium',
      });
    }

    // Clarity warning
    if (result.clarity && result.clarity.level === 'poor') {
      highlights.push({
        type: 'clarity',
        message: `Clarity score is ${result.clarity.score}/100. Consider simplifying your writing.`,
        severity: 'high',
      });
    }

    // Readability issues
    if (result.readability?.issues && result.readability.issues.length > 0) {
      highlights.push({
        type: 'readability',
        count: result.readability.issues.length,
        message: `Found ${result.readability.issues.length} readability issue(s)`,
        severity: result.readability.issues.length > 5 ? 'high' : 'medium',
      });
    }

    // Complexity warning
    if (result.readability?.fleschKincaid > 12) {
      highlights.push({
        type: 'complexity',
        message:
          'Writing is college-level. Consider simplifying for broader audience.',
        severity: 'medium',
      });
    }

    // Passive voice warning
    if (result.readability?.passiveVoiceCount > 2) {
      highlights.push({
        type: 'passive_voice',
        count: result.readability.passiveVoiceCount,
        message: `${result.readability.passiveVoiceCount} sentence(s) use passive voice`,
        severity: 'low',
      });
    }

    return highlights;
  }
}
