import { READABILITY_THRESHOLDS } from '@vectorwrite/shared';
import type { ReadabilityResult, ReadabilityIssue } from '@vectorwrite/shared';

/**
 * Common abbreviations that should not trigger sentence splits
 */
const ABBREVIATIONS = [
  'Mr', 'Mrs', 'Ms', 'Dr', 'Prof', 'Sr', 'Jr', 'vs', 'etc', 'Inc', 'Ltd', 'Corp',
  'e.g', 'i.e', 'cf', 'al', 'Fig', 'fig', 'Vol', 'vol', 'No', 'no', 'pp', 'p',
  'Jan', 'Feb', 'Mar', 'Apr', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

/**
 * Common words with known syllable counts (exceptions to algorithmic counting)
 */
const SYLLABLE_OVERRIDES: Record<string, number> = {
  'area': 3, 'idea': 3, 'real': 2, 'really': 3, 'beautiful': 4,
  'queue': 1, 'unique': 2, 'technique': 2, 'create': 2, 'created': 3,
  'business': 2, 'every': 2, 'different': 3, 'interesting': 4,
  'comfortable': 4, 'vegetable': 4, 'chocolate': 3, 'camera': 3,
  'family': 3, 'favorite': 3, 'separate': 3, 'temperature': 4,
  'literature': 4, 'average': 3, 'general': 3, 'natural': 3,
  'several': 3, 'federal': 3, 'however': 3, 'evening': 3,
};

export class ReadabilityAnalyzer {
  static analyze(text: string): ReadabilityResult {
    const sentences = this.splitSentences(text);
    const words = this.extractWords(text);
    
    // Guard against empty input - prevent division by zero
    const totalSentences = Math.max(sentences.length, 1);
    const totalWords = Math.max(words.length, 1);
    
    const syllableCounts = words.map((w) => this.countSyllables(w));
    const totalSyllables = syllableCounts.length > 0 
      ? syllableCounts.reduce((a, b) => a + b, 0) 
      : 1;
    const complexWords = syllableCounts.filter(
      (s) => s >= READABILITY_THRESHOLDS.COMPLEX_SYLLABLES
    ).length;

    // Safe division with fallbacks
    const avgSentenceLength = totalWords / totalSentences;
    const avgSyllablesPerWord = totalSyllables / totalWords;
    const complexWordRatio = totalWords > 0 ? complexWords / totalWords : 0;

    // Flesch-Kincaid Grade Level (clamped to 0-18 range)
    const fleschKincaidRaw =
      0.39 * avgSentenceLength + 11.8 * avgSyllablesPerWord - 15.59;
    const fleschKincaid = Math.max(0, Math.min(18, fleschKincaidRaw));

    // Flesch Reading Ease (clamped to 0-100 range)
    const fleschReadingEaseRaw =
      206.835 - 1.015 * avgSentenceLength - 84.6 * avgSyllablesPerWord;
    const fleschReadingEase = Math.max(0, Math.min(100, fleschReadingEaseRaw));

    // Gunning Fog Index (clamped to 0-20 range)
    const gunningFogRaw = 0.4 * (avgSentenceLength + 100 * complexWordRatio);
    const gunningFog = Math.max(0, Math.min(20, gunningFogRaw));

    // Detect issues
    const issues = this.detectIssues(sentences, text);

    // Determine grade and difficulty
    const grade = this.getGradeLabel(fleschKincaid);
    const difficulty = this.getDifficulty(fleschReadingEase);

    return {
      fleschKincaid: Math.round(fleschKincaid * 10) / 10,
      fleschReadingEase: Math.round(fleschReadingEase * 10) / 10,
      gunningFog: Math.round(gunningFog * 10) / 10,
      avgSentenceLength: Math.round(avgSentenceLength * 10) / 10,
      avgSyllablesPerWord: Math.round(avgSyllablesPerWord * 100) / 100,
      complexWordRatio: Math.round(complexWordRatio * 100) / 100,
      passiveVoiceCount: this.countPassiveVoice(sentences),
      grade,
      difficulty,
      issues,
    };
  }

  /**
   * Split text into sentences, handling abbreviations and edge cases
   */
  private static splitSentences(text: string): string[] {
    if (!text || text.trim().length === 0) {
      return [];
    }

    // Protect abbreviations by replacing their periods with a placeholder
    let protected_text = text;
    for (const abbr of ABBREVIATIONS) {
      const pattern = new RegExp(`\\b${abbr}\\.`, 'g');
      protected_text = protected_text.replace(pattern, `${abbr}<ABBR_DOT>`);
    }

    // Protect decimal numbers (e.g., 3.14, $5.99)
    protected_text = protected_text.replace(/(\d)\.(\d)/g, '$1<NUM_DOT>$2');

    // Protect ellipsis
    protected_text = protected_text.replace(/\.{3}/g, '<ELLIPSIS>');

    // Split on sentence-ending punctuation
    const sentences = protected_text.match(/[^.!?]+[.!?]+/g) || [protected_text];

    // Restore protected characters
    return sentences.map((s) =>
      s
        .replace(/<ABBR_DOT>/g, '.')
        .replace(/<NUM_DOT>/g, '.')
        .replace(/<ELLIPSIS>/g, '...')
        .trim()
    ).filter((s) => s.length > 0);
  }

  private static extractWords(text: string): string[] {
    if (!text) return [];
    return text.toLowerCase().match(/[a-z']+/g) || [];
  }

  /**
   * Count syllables in a word using rules and dictionary overrides
   */
  private static countSyllables(word: string): number {
    if (!word) return 1;
    
    const lowerWord = word.toLowerCase();
    
    // Check dictionary overrides first
    if (SYLLABLE_OVERRIDES[lowerWord]) {
      return SYLLABLE_OVERRIDES[lowerWord];
    }

    // Algorithmic syllable counting
    let processedWord = lowerWord;
    
    // Remove silent e at end (but not -le which is syllabic)
    processedWord = processedWord.replace(/(?:[^laeiouy]es|[^laeiouy]e)$/, '');
    
    // Remove -ed suffix if preceded by consonant (not syllabic)
    processedWord = processedWord.replace(/(?<=[^aeiou])ed$/, '');
    
    // Remove leading y (not a vowel at start)
    processedWord = processedWord.replace(/^y/, '');

    // Count vowel groups
    const syllables = processedWord.match(/[aeiouy]+/g);
    const count = syllables ? syllables.length : 1;
    
    // Ensure at least 1 syllable
    return Math.max(1, count);
  }

  /**
   * Count passive voice constructions with improved accuracy
   * Excludes common false positives (adjectives ending in -ed)
   */
  private static countPassiveVoice(sentences: string[]): number {
    // Common -ed adjectives that aren't passive voice
    const edAdjectives = new Set([
      'interested', 'excited', 'bored', 'tired', 'worried', 'surprised',
      'pleased', 'satisfied', 'disappointed', 'confused', 'amazed',
      'concerned', 'relaxed', 'stressed', 'married', 'divorced',
      'complicated', 'sophisticated', 'dedicated', 'educated',
    ]);

    let count = 0;
    for (const sentence of sentences) {
      // Match "be verb + word ending in -ed"
      const matches = sentence.match(
        /\b(am|is|are|was|were|be|been|being)\s+(\w+ed)\b/gi
      );
      
      if (matches) {
        for (const match of matches) {
          const parts = match.toLowerCase().split(/\s+/);
          const edWord = parts[parts.length - 1];
          
          // Only count if not a common adjective
          if (!edAdjectives.has(edWord)) {
            count++;
            break; // Count sentence once even if multiple passive constructions
          }
        }
      }
    }
    
    return count;
  }

  /**
   * Get grade label with correct ordinal suffixes
   */
  private static getGradeLabel(score: number): string {
    if (score < 1) return 'Kindergarten';
    
    const rounded = Math.round(score);
    
    if (rounded >= 13) return 'College level';
    
    // Determine ordinal suffix
    const lastDigit = rounded % 10;
    const lastTwoDigits = rounded % 100;
    
    let suffix: string;
    if (lastTwoDigits >= 11 && lastTwoDigits <= 13) {
      suffix = 'th'; // 11th, 12th, 13th
    } else if (lastDigit === 1) {
      suffix = 'st';
    } else if (lastDigit === 2) {
      suffix = 'nd';
    } else if (lastDigit === 3) {
      suffix = 'rd';
    } else {
      suffix = 'th';
    }
    
    return `${rounded}${suffix} grade`;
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
