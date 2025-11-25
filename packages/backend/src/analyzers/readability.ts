import { READABILITY_THRESHOLDS } from '@vectorwrite/shared';
import type { ReadabilityResult, ReadabilityIssue } from '@vectorwrite/shared';

export class ReadabilityAnalyzer {
  static analyze(text: string): ReadabilityResult {
    const sentences = this.splitSentences(text);
    const words = this.extractWords(text);
    const syllableCounts = words.map((w) => this.countSyllables(w));

    const totalSentences = sentences.length || 1;
    const totalWords = words.length || 1;
    const totalSyllables = syllableCounts.reduce((a, b) => a + b, 0);
    const complexWords = syllableCounts.filter(
      (s) => s >= READABILITY_THRESHOLDS.COMPLEX_SYLLABLES
    ).length;

    const avgSentenceLength = totalWords / totalSentences;
    const avgSyllablesPerWord = totalSyllables / totalWords;

    // Flesch-Kincaid Grade Level
    const fleschKincaid =
      0.39 * avgSentenceLength + 11.8 * avgSyllablesPerWord - 15.59;

    // Flesch Reading Ease
    const fleschReadingEase =
      206.835 - 1.015 * avgSentenceLength - 84.6 * avgSyllablesPerWord;

    // Gunning Fog Index
    const gunningFog =
      0.4 * (avgSentenceLength + 100 * (complexWords / totalWords));

    // Detect issues
    const issues = this.detectIssues(sentences, text);

    // Determine grade and difficulty
    const grade = this.getGradeLabel(fleschKincaid);
    const difficulty = this.getDifficulty(fleschReadingEase);

    return {
      fleschKincaid: Math.round(fleschKincaid * 10) / 10,
      fleschReadingEase: Math.max(
        0,
        Math.min(100, Math.round(fleschReadingEase * 10) / 10)
      ),
      gunningFog: Math.round(gunningFog * 10) / 10,
      avgSentenceLength: Math.round(avgSentenceLength * 10) / 10,
      avgSyllablesPerWord: Math.round(avgSyllablesPerWord * 100) / 100,
      complexWordRatio: Math.round((complexWords / totalWords) * 100) / 100,
      passiveVoiceCount: this.countPassiveVoice(sentences),
      grade,
      difficulty,
      issues,
    };
  }

  private static splitSentences(text: string): string[] {
    return text.match(/[^.!?]+[.!?]+/g) || [text];
  }

  private static extractWords(text: string): string[] {
    return text.toLowerCase().match(/[a-z']+/g) || [];
  }

  private static countSyllables(word: string): number {
    word = word.toLowerCase().replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
    word = word.replace(/^y/, '');
    const syllables = word.match(/[aeiouy]{1,2}/g);
    return syllables ? syllables.length : 1;
  }

  private static countPassiveVoice(sentences: string[]): number {
    const passivePattern = /\b(am|is|are|was|were|be|been|being)\s+\w+ed\b/gi;
    return sentences.filter((s) => passivePattern.test(s)).length;
  }

  private static getGradeLabel(score: number): string {
    if (score < 1) return 'Kindergarten';
    if (score < 6) return `${Math.round(score)}th grade`;
    if (score < 9) return `${Math.round(score)}th grade`;
    if (score < 13) return `${Math.round(score)}th grade`;
    return 'College level';
  }

  private static getDifficulty(
    readingEase: number
  ): 'easy' | 'standard' | 'difficult' {
    if (readingEase >= 70) return 'easy';
    if (readingEase >= 50) return 'standard';
    return 'difficult';
  }

  private static detectIssues(
    sentences: string[],
    fullText: string
  ): ReadabilityIssue[] {
    const issues: ReadabilityIssue[] = [];
    let position = 0;

    for (const sentence of sentences) {
      const start = fullText.indexOf(sentence, position);
      const end = start + sentence.length;
      position = end;

      const wordCount = sentence.split(/\s+/).length;

      // Long sentence detection
      if (wordCount > READABILITY_THRESHOLDS.LONG_SENTENCE_WORDS) {
        issues.push({
          type: 'long_sentence',
          sentence,
          position: { start, end },
          suggestion: `This sentence has ${wordCount} words. Consider breaking it into shorter sentences for clarity.`,
        });
      }

      // Passive voice detection
      if (/\b(am|is|are|was|were|be|been|being)\s+\w+ed\b/i.test(sentence)) {
        issues.push({
          type: 'passive_voice',
          sentence,
          position: { start, end },
          suggestion:
            'Consider using active voice for more direct, engaging writing.',
        });
      }
    }

    return issues;
  }
}
