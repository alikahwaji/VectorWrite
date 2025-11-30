/**
 * Unit tests for ReadabilityAnalyzer
 */

import { describe, it, expect } from 'vitest';
import { ReadabilityAnalyzer } from '../analyzers/readability.js';

describe('ReadabilityAnalyzer', () => {
  describe('analyze', () => {
    it('should analyze simple text', () => {
      const text = 'The cat sat on the mat.';
      const result = ReadabilityAnalyzer.analyze(text);

      expect(result).toHaveProperty('fleschKincaid');
      expect(result).toHaveProperty('fleschReadingEase');
      expect(result).toHaveProperty('gunningFog');
      expect(result).toHaveProperty('avgSentenceLength');
      expect(result).toHaveProperty('grade');
      expect(result).toHaveProperty('difficulty');
    });

    it('should calculate low grade level for simple text', () => {
      const text = 'The cat sat. The dog ran. The bird flew.';
      const result = ReadabilityAnalyzer.analyze(text);

      expect(result.fleschKincaid).toBeLessThan(5);
      expect(result.difficulty).toBe('easy');
    });

    it('should calculate higher grade level for complex text', () => {
      const text =
        'The implementation of sophisticated algorithmic methodologies necessitates comprehensive understanding of computational complexity theory.';
      const result = ReadabilityAnalyzer.analyze(text);

      expect(result.fleschKincaid).toBeGreaterThan(10);
      expect(result.difficulty).toBe('difficult');
    });

    it('should count sentences correctly', () => {
      const text = 'First sentence. Second sentence! Third sentence?';
      const result = ReadabilityAnalyzer.analyze(text);

      expect(result.avgSentenceLength).toBeGreaterThan(0);
    });

    it('should calculate average syllables per word', () => {
      const text = 'Cat sat.'; // All single-syllable words
      const result = ReadabilityAnalyzer.analyze(text);

      expect(result.avgSyllablesPerWord).toBeCloseTo(1, 1);
    });

    it('should detect complex words', () => {
      const text =
        'Implementation consideration systematically extraordinarily.'; // Multi-syllable words
      const result = ReadabilityAnalyzer.analyze(text);

      expect(result.complexWordRatio).toBeGreaterThan(0.5);
    });

    it('should handle empty text gracefully', () => {
      const text = '';
      const result = ReadabilityAnalyzer.analyze(text);

      expect(result.fleschKincaid).toBeDefined();
      expect(result.avgSentenceLength).toBe(1); // Default to 1 to avoid division by zero
    });

    it('should clamp Flesch Reading Ease between 0 and 100', () => {
      const veryEasyText = 'Cat. Dog. Run. Sit. Go. Yes. No.';
      const result1 = ReadabilityAnalyzer.analyze(veryEasyText);
      expect(result1.fleschReadingEase).toBeLessThanOrEqual(100);
      expect(result1.fleschReadingEase).toBeGreaterThanOrEqual(0);

      const veryHardText =
        'Antidisestablishmentarianism characteristically intellectualization.';
      const result2 = ReadabilityAnalyzer.analyze(veryHardText);
      expect(result2.fleschReadingEase).toBeGreaterThanOrEqual(0);
    });
  });

  describe('passive voice detection', () => {
    it('should detect passive voice with -ed endings', () => {
      const text = 'The ball was kicked by John.';
      const result = ReadabilityAnalyzer.analyze(text);

      expect(result.passiveVoiceCount).toBe(1);
      expect(result.issues.some((i) => i.type === 'passive_voice')).toBe(true);
    });

    it('should detect multiple passive voice instances', () => {
      const text = 'The cake was baked. The room was cleaned.';
      const result = ReadabilityAnalyzer.analyze(text);

      expect(result.passiveVoiceCount).toBe(2);
    });

    it('should not flag active voice as passive', () => {
      const text = 'John threw the ball.';
      const result = ReadabilityAnalyzer.analyze(text);

      expect(result.passiveVoiceCount).toBe(0);
    });

    it('should detect various passive forms', () => {
      const text =
        'It is done. They are finished. It was completed. Being tested.';
      const result = ReadabilityAnalyzer.analyze(text);

      expect(result.passiveVoiceCount).toBeGreaterThan(0);
    });
  });

  describe('long sentence detection', () => {
    it('should flag sentences that are too long', () => {
      // Create a sentence with more than 25 words (default threshold)
      const longSentence =
        'This is a very long sentence that contains many words and should definitely be flagged as being too long for easy readability and comprehension by most readers who prefer shorter more concise sentences.';
      const result = ReadabilityAnalyzer.analyze(longSentence);

      expect(result.issues.some((i) => i.type === 'long_sentence')).toBe(true);
    });

    it('should not flag short sentences', () => {
      const shortText = 'This is short.';
      const result = ReadabilityAnalyzer.analyze(shortText);

      expect(result.issues.some((i) => i.type === 'long_sentence')).toBe(
        false
      );
    });

    it('should include word count in suggestion', () => {
      const longSentence =
        'This is a very long sentence that contains many words and should definitely be flagged as being too long for easy readability and comprehension by most readers who prefer shorter more concise sentences.';
      const result = ReadabilityAnalyzer.analyze(longSentence);

      const longSentenceIssue = result.issues.find(
        (i) => i.type === 'long_sentence'
      );
      expect(longSentenceIssue?.suggestion).toMatch(/\d+ words/);
    });
  });

  describe('grade level classification', () => {
    it('should classify kindergarten level', () => {
      const text = 'I go. I see.';
      const result = ReadabilityAnalyzer.analyze(text);

      expect(result.grade).toBe('Kindergarten');
    });

    it('should classify grade school levels', () => {
      const text = 'The dog likes to play in the park with other animals.';
      const result = ReadabilityAnalyzer.analyze(text);

      expect(result.grade).toMatch(/grade/);
    });

    it('should classify college level', () => {
      const text =
        'The implementation of sophisticated algorithmic methodologies necessitates comprehensive understanding of computational complexity theory and requires substantial analytical capabilities.';
      const result = ReadabilityAnalyzer.analyze(text);

      expect(result.grade).toBe('College level');
    });
  });

  describe('difficulty classification', () => {
    it('should classify easy text', () => {
      const text = 'The cat sat on the mat.';
      const result = ReadabilityAnalyzer.analyze(text);

      expect(result.difficulty).toBe('easy');
    });

    it('should classify standard text', () => {
      const text =
        'The software development process requires careful planning and execution.';
      const result = ReadabilityAnalyzer.analyze(text);

      expect(['standard', 'difficult']).toContain(result.difficulty);
    });

    it('should classify difficult text', () => {
      const text =
        'Antidisestablishmentarianism characteristically intellectualization prestidigitation.';
      const result = ReadabilityAnalyzer.analyze(text);

      expect(result.difficulty).toBe('difficult');
    });
  });

  describe('issue detection', () => {
    it('should include position information for issues', () => {
      const text = 'The ball was thrown.';
      const result = ReadabilityAnalyzer.analyze(text);

      const issue = result.issues[0];
      if (issue) {
        expect(issue.position).toHaveProperty('start');
        expect(issue.position).toHaveProperty('end');
        expect(issue.position.start).toBeGreaterThanOrEqual(0);
        expect(issue.position.end).toBeGreaterThan(issue.position.start);
      }
    });

    it('should include sentence text in issues', () => {
      const text = 'The cake was baked.';
      const result = ReadabilityAnalyzer.analyze(text);

      const issue = result.issues[0];
      if (issue) {
        expect(issue.sentence).toContain('cake');
      }
    });

    it('should provide helpful suggestions', () => {
      const text = 'The document was reviewed.';
      const result = ReadabilityAnalyzer.analyze(text);

      const issue = result.issues.find((i) => i.type === 'passive_voice');
      if (issue) {
        expect(issue.suggestion).toContain('active voice');
      }
    });
  });

  describe('syllable counting', () => {
    it('should count syllables in simple words', () => {
      const text = 'cat dog run'; // All single syllable
      const result = ReadabilityAnalyzer.analyze(text);

      expect(result.avgSyllablesPerWord).toBeCloseTo(1, 1);
    });

    it('should count syllables in multi-syllable words', () => {
      const text = 'beautiful yesterday computer'; // 3, 3, 3 syllables
      const result = ReadabilityAnalyzer.analyze(text);

      expect(result.avgSyllablesPerWord).toBeGreaterThan(2);
    });

    it('should handle words with silent e', () => {
      const text = 'like time hope'; // Silent e, should be 1 syllable each
      const result = ReadabilityAnalyzer.analyze(text);

      expect(result.avgSyllablesPerWord).toBeCloseTo(1, 1);
    });
  });

  describe('edge cases', () => {
    it('should handle text with only punctuation', () => {
      const text = '...!!!???';
      const result = ReadabilityAnalyzer.analyze(text);

      expect(result).toBeDefined();
      expect(result.avgSentenceLength).toBe(1);
    });

    it('should handle text with numbers', () => {
      const text = 'There are 123 apples.';
      const result = ReadabilityAnalyzer.analyze(text);

      expect(result).toBeDefined();
    });

    it('should handle text with contractions', () => {
      const text = "I'm happy. You're sad. We're together.";
      const result = ReadabilityAnalyzer.analyze(text);

      expect(result).toBeDefined();
      expect(result.avgSentenceLength).toBeGreaterThan(0);
    });

    it('should handle mixed case text', () => {
      const text = 'The QUICK brown FOX jumps.';
      const result = ReadabilityAnalyzer.analyze(text);

      expect(result).toBeDefined();
    });

    it('should handle text with special characters', () => {
      const text = 'Hello @ world! #testing $money.';
      const result = ReadabilityAnalyzer.analyze(text);

      expect(result).toBeDefined();
    });
  });
});
