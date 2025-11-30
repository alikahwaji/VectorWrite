import type { TextChunk } from '../utils/chunking.js';

/**
 * Result of tone classification for a single chunk or document.
 */
export interface ToneResult {
  /** The primary (most confident) tone label */
  primary: string;
  /** Confidence score for the primary tone (0-1) */
  confidence: number;
  /** Breakdown of all detected tones with their scores */
  breakdown: Record<string, number>;
}

/**
 * Input for tone aggregation containing chunk and classification results.
 */
export interface ChunkToneResult {
  chunk: TextChunk;
  labels: Array<{ label: string; score: number }>;
}

/**
 * Service responsible for aggregating tone analysis results across multiple text chunks.
 *
 * When analyzing long documents that are split into chunks, this service combines
 * the individual chunk tone classifications into a single overall result, weighted
 * by chunk length for accuracy.
 *
 * @example
 * ```typescript
 * const aggregator = new ToneAggregator();
 * const result = aggregator.aggregate(chunkResults);
 * console.log(result.primary); // "formal"
 * console.log(result.confidence); // 0.85
 * ```
 */
export class ToneAggregator {
  /**
   * Aggregates tone results from multiple chunks.
   * Weights scores by chunk text length for more accurate overall tone detection.
   *
   * @param chunkResults - Array of chunk results with tone classifications
   * @returns Aggregated tone result with primary tone, confidence, and breakdown
   *
   * @remarks
   * The algorithm:
   * 1. Calculates weight for each chunk based on its text length
   * 2. Multiplies each tone score by its chunk's weight
   * 3. Sums weighted scores across all chunks
   * 4. Returns the tone with highest weighted score as primary
   */
  aggregate(chunkResults: ChunkToneResult[]): ToneResult {
    // Handle empty input
    if (chunkResults.length === 0) {
      return {
        primary: 'unknown',
        confidence: 0,
        breakdown: {},
      };
    }

    // Calculate total text length for weighting
    const totalLength = chunkResults.reduce(
      (sum, result) => sum + result.chunk.text.length,
      0
    );

    // Aggregate weighted scores
    const weightedScores: Record<string, number> = {};

    for (const result of chunkResults) {
      // Calculate this chunk's weight (0-1) based on its proportion of total text
      const weight = result.chunk.text.length / totalLength;

      // Apply weight to each tone label's score
      for (const label of result.labels) {
        const currentScore = weightedScores[label.label] || 0;
        weightedScores[label.label] = currentScore + label.score * weight;
      }
    }

    // Sort by score to find primary tone
    const entries = Object.entries(weightedScores);
    entries.sort((a, b) => b[1] - a[1]);

    return {
      primary: entries[0]?.[0] || 'unknown',
      confidence: entries[0]?.[1] || 0,
      breakdown: weightedScores,
    };
  }

  /**
   * Converts simple classification labels to a ToneResult.
   * Useful for single-chunk documents that don't need aggregation.
   *
   * @param labels - Array of classification labels with scores
   * @returns ToneResult with primary tone and breakdown
   */
  fromSingleClassification(
    labels: Array<{ label: string; score: number }>
  ): ToneResult {
    if (labels.length === 0) {
      return {
        primary: 'unknown',
        confidence: 0,
        breakdown: {},
      };
    }

    return {
      primary: labels[0].label,
      confidence: labels[0].score,
      breakdown: Object.fromEntries(labels.map((l) => [l.label, l.score])),
    };
  }
}
