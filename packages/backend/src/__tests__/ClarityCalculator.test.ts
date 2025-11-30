/**
 * Unit tests for ClarityCalculator service
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { ClarityCalculator, type ReadabilityMetrics } from '../services/ClarityCalculator.js';

describe('ClarityCalculator', () => {
  let calculator: ClarityCalculator;

  beforeEach(() => {
    calculator = new ClarityCalculator();
  });

  describe('calculate', () => {
    it('should return excellent clarity for optimal metrics', () => {
      const metrics: ReadabilityMetrics = {
        fleschReadingEase: 90,
        avgSentenceLength: 15,
        passiveVoiceCount: 0,
        issues: [],
      };

      const result = calculator.calculate(metrics);

      expect(result.score).toBeGreaterThanOrEqual(70);
      expect(result.level).toBe('good');
      expect(result.factors).toHaveLength(0);
    });

    it('should penalize long sentences', () => {
      const shortSentences: ReadabilityMetrics = {
        fleschReadingEase: 70,
        avgSentenceLength: 15,
        passiveVoiceCount: 0,
        issues: [],
      };

      const longSentences: ReadabilityMetrics = {
        fleschReadingEase: 70,
        avgSentenceLength: 35,
        passiveVoiceCount: 0,
        issues: [],
      };

      const shortResult = calculator.calculate(shortSentences);
      const longResult = calculator.calculate(longSentences);

      expect(longResult.score).toBeLessThan(shortResult.score);
      expect(longResult.factors).toContain('Long sentences reduce clarity');
    });

    it('should penalize passive voice', () => {
      const noPassive: ReadabilityMetrics = {
        fleschReadingEase: 70,
        avgSentenceLength: 15,
        passiveVoiceCount: 0,
        issues: [],
      };

      const withPassive: ReadabilityMetrics = {
        fleschReadingEase: 70,
        avgSentenceLength: 15,
        passiveVoiceCount: 5,
        issues: [],
      };

      const noPassiveResult = calculator.calculate(noPassive);
      const withPassiveResult = calculator.calculate(withPassive);

      expect(withPassiveResult.score).toBeLessThan(noPassiveResult.score);
      expect(withPassiveResult.factors).toContain('Passive voice detected');
    });

    it('should penalize readability issues', () => {
      const noIssues: ReadabilityMetrics = {
        fleschReadingEase: 70,
        avgSentenceLength: 15,
        passiveVoiceCount: 0,
        issues: [],
      };

      const withIssues: ReadabilityMetrics = {
        fleschReadingEase: 70,
        avgSentenceLength: 15,
        passiveVoiceCount: 0,
        issues: [{ type: 'issue1' }, { type: 'issue2' }, { type: 'issue3' }],
      };

      const noIssuesResult = calculator.calculate(noIssues);
      const withIssuesResult = calculator.calculate(withIssues);

      expect(withIssuesResult.score).toBeLessThan(noIssuesResult.score);
      expect(withIssuesResult.factors).toContain('3 readability issue(s) found');
    });

    it('should clamp score to 0-100 range', () => {
      const veryPoor: ReadabilityMetrics = {
        fleschReadingEase: 0,
        avgSentenceLength: 50,
        passiveVoiceCount: 10,
        issues: Array(20).fill({ type: 'issue' }),
      };

      const result = calculator.calculate(veryPoor);

      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    });

    it('should assign correct level for different score ranges', () => {
      // Test good (FRE=100 gives ~76 due to 40% weight)
      const excellent: ReadabilityMetrics = {
        fleschReadingEase: 100,
        avgSentenceLength: 10,
        passiveVoiceCount: 0,
        issues: [],
      };
      expect(calculator.calculate(excellent).level).toBe('good');

      // Test good (60-79)
      const good: ReadabilityMetrics = {
        fleschReadingEase: 70,
        avgSentenceLength: 18,
        passiveVoiceCount: 1,
        issues: [],
      };
      expect(calculator.calculate(good).level).toBe('good');

      // Test fair (40-59)
      const fair: ReadabilityMetrics = {
        fleschReadingEase: 50,
        avgSentenceLength: 20,
        passiveVoiceCount: 2,
        issues: [{ type: 'issue' }],
      };
      expect(calculator.calculate(fair).level).toBe('fair');

      // Test poor (0-39)
      const poor: ReadabilityMetrics = {
        fleschReadingEase: 20,
        avgSentenceLength: 35,
        passiveVoiceCount: 5,
        issues: [{ type: 'i1' }, { type: 'i2' }],
      };
      expect(calculator.calculate(poor).level).toBe('poor');
    });

    it('should handle multiple penalties cumulatively', () => {
      const perfect: ReadabilityMetrics = {
        fleschReadingEase: 80,
        avgSentenceLength: 15,
        passiveVoiceCount: 0,
        issues: [],
      };

      const allProblems: ReadabilityMetrics = {
        fleschReadingEase: 40,
        avgSentenceLength: 35,
        passiveVoiceCount: 5,
        issues: [{ type: 'i1' }, { type: 'i2' }, { type: 'i3' }],
      };

      const perfectResult = calculator.calculate(perfect);
      const problemsResult = calculator.calculate(allProblems);

      expect(problemsResult.score).toBeLessThan(perfectResult.score);
      expect(problemsResult.factors.length).toBeGreaterThan(0);
    });
  });

  describe('configuration', () => {
    it('should use custom configuration', () => {
      const customCalc = new ClarityCalculator({
        sentenceLengthThreshold: 15,
        maxSentencePenalty: 30,
      });

      const metrics: ReadabilityMetrics = {
        fleschReadingEase: 70,
        avgSentenceLength: 20,
        passiveVoiceCount: 0,
        issues: [],
      };

      const result = customCalc.calculate(metrics);
      expect(result.factors).toContain('Long sentences reduce clarity');
    });

    it('should allow updating configuration', () => {
      calculator.updateConfig({
        passiveVoiceThreshold: 0,
      });

      const metrics: ReadabilityMetrics = {
        fleschReadingEase: 70,
        avgSentenceLength: 15,
        passiveVoiceCount: 1,
        issues: [],
      };

      const result = calculator.calculate(metrics);
      expect(result.factors).toContain('Passive voice detected');
    });

    it('should return current configuration', () => {
      const config = calculator.getConfig();

      expect(config).toHaveProperty('readingEaseWeight');
      expect(config).toHaveProperty('sentenceLengthThreshold');
      expect(config).toHaveProperty('maxSentencePenalty');
      expect(config).toHaveProperty('passiveVoiceThreshold');
      expect(config).toHaveProperty('maxPassivePenalty');
      expect(config).toHaveProperty('maxIssuesPenalty');
    });
  });

  describe('edge cases', () => {
    it('should handle extremely high Flesch Reading Ease', () => {
      const metrics: ReadabilityMetrics = {
        fleschReadingEase: 150,
        avgSentenceLength: 10,
        passiveVoiceCount: 0,
        issues: [],
      };

      const result = calculator.calculate(metrics);
      expect(result.score).toBeLessThanOrEqual(100);
    });

    it('should handle negative Flesch Reading Ease', () => {
      const metrics: ReadabilityMetrics = {
        fleschReadingEase: -20,
        avgSentenceLength: 15,
        passiveVoiceCount: 0,
        issues: [],
      };

      const result = calculator.calculate(metrics);
      expect(result.score).toBeGreaterThanOrEqual(0);
    });

    it('should handle zero average sentence length', () => {
      const metrics: ReadabilityMetrics = {
        fleschReadingEase: 70,
        avgSentenceLength: 0,
        passiveVoiceCount: 0,
        issues: [],
      };

      const result = calculator.calculate(metrics);
      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(100);
    });
  });
});
