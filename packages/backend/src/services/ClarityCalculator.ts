/**
 * Readability metrics required for clarity calculation.
 */
export interface ReadabilityMetrics {
  /** Flesch Reading Ease score (0-100, higher is easier) */
  fleschReadingEase: number;
  /** Average sentence length in words */
  avgSentenceLength: number;
  /** Number of sentences using passive voice */
  passiveVoiceCount: number;
  /** Array of identified readability issues */
  issues: unknown[];
}

/**
 * Result of clarity score calculation.
 */
export interface ClarityScore {
  /** Overall clarity score (0-100, higher is clearer) */
  score: number;
  /** Qualitative level of clarity */
  level: 'excellent' | 'good' | 'fair' | 'poor';
  /** Human-readable factors affecting the score */
  factors: string[];
}

/**
 * Configuration for clarity calculation weights and thresholds.
 */
export interface ClarityConfig {
  /** Weight for Flesch Reading Ease in final score (0-1) */
  readingEaseWeight: number;
  /** Sentence length threshold before applying penalty */
  sentenceLengthThreshold: number;
  /** Maximum sentence length penalty */
  maxSentencePenalty: number;
  /** Passive voice count threshold before applying penalty */
  passiveVoiceThreshold: number;
  /** Maximum passive voice penalty */
  maxPassivePenalty: number;
  /** Maximum penalty for readability issues */
  maxIssuesPenalty: number;
}

/**
 * Default configuration for clarity calculation.
 */
const DEFAULT_CONFIG: ClarityConfig = {
  readingEaseWeight: 0.4,
  sentenceLengthThreshold: 25,
  maxSentencePenalty: 20,
  passiveVoiceThreshold: 2,
  maxPassivePenalty: 15,
  maxIssuesPenalty: 20,
};

/**
 * Service responsible for calculating text clarity scores.
 *
 * Clarity is determined by multiple readability factors:
 * - Flesch Reading Ease score (40% weight)
 * - Sentence length (penalty for long sentences)
 * - Passive voice usage (penalty for excessive use)
 * - Readability issues (penalty based on count)
 *
 * @example
 * ```typescript
 * const calculator = new ClarityCalculator();
 * const clarity = calculator.calculate({
 *   fleschReadingEase: 70,
 *   avgSentenceLength: 15,
 *   passiveVoiceCount: 1,
 *   issues: []
 * });
 * console.log(clarity.score); // 88
 * console.log(clarity.level); // "excellent"
 * ```
 */
export class ClarityCalculator {
  private config: ClarityConfig;

  /**
   * Creates a new ClarityCalculator instance.
   *
   * @param config - Optional configuration to override defaults
   */
  constructor(config?: Partial<ClarityConfig>) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  /**
   * Calculates a clarity score based on readability metrics.
   *
   * @param readability - Readability metrics from text analysis
   * @returns Clarity score with level and contributing factors
   *
   * @remarks
   * The algorithm:
   * 1. Start with base score from Flesch Reading Ease (40% weight)
   * 2. Apply penalty for long sentences (> 25 words)
   * 3. Apply penalty for passive voice (> 2 instances)
   * 4. Apply penalty for readability issues (4 points each)
   * 5. Clamp final score to 0-100 range
   * 6. Assign qualitative level based on thresholds
   */
  calculate(readability: ReadabilityMetrics): ClarityScore {
    let score = 100;
    const factors: string[] = [];

    // Base score from Flesch Reading Ease
    const readingEaseScore = Math.max(
      0,
      Math.min(100, readability.fleschReadingEase)
    );
    score =
      readingEaseScore * this.config.readingEaseWeight +
      60 * (1 - this.config.readingEaseWeight);

    // Penalty for long sentences
    if (readability.avgSentenceLength > this.config.sentenceLengthThreshold) {
      const penalty = Math.min(
        this.config.maxSentencePenalty,
        (readability.avgSentenceLength - this.config.sentenceLengthThreshold) *
          2
      );
      score -= penalty;
      factors.push('Long sentences reduce clarity');
    }

    // Penalty for passive voice
    if (readability.passiveVoiceCount > this.config.passiveVoiceThreshold) {
      const penalty = Math.min(
        this.config.maxPassivePenalty,
        readability.passiveVoiceCount * 3
      );
      score -= penalty;
      factors.push('Passive voice detected');
    }

    // Penalty for readability issues
    const issueCount = readability.issues.length;
    if (issueCount > 0) {
      const penalty = Math.min(this.config.maxIssuesPenalty, issueCount * 4);
      score -= penalty;
      factors.push(`${issueCount} readability issue(s) found`);
    }

    // Clamp score to valid range
    score = Math.max(0, Math.min(100, Math.round(score)));

    // Assign qualitative level
    const level = this.getLevel(score);

    return { score, level, factors };
  }

  /**
   * Determines the qualitative clarity level based on score.
   *
   * @param score - Numeric clarity score (0-100)
   * @returns Qualitative level
   *
   * @remarks
   * Thresholds:
   * - Excellent: 80+
   * - Good: 60-79
   * - Fair: 40-59
   * - Poor: 0-39
   */
  private getLevel(score: number): 'excellent' | 'good' | 'fair' | 'poor' {
    if (score >= 80) return 'excellent';
    if (score >= 60) return 'good';
    if (score >= 40) return 'fair';
    return 'poor';
  }

  /**
   * Updates the calculator's configuration.
   *
   * @param config - Partial configuration to merge with current settings
   */
  updateConfig(config: Partial<ClarityConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Gets the current configuration.
   *
   * @returns Current clarity calculation configuration
   */
  getConfig(): Readonly<ClarityConfig> {
    return { ...this.config };
  }
}
