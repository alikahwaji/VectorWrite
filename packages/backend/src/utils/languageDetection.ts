/**
 * Simple Language Detection
 *
 * Detects if text is primarily English-based on character frequency
 * and common English words.
 */

// Common English words (stop words)
const COMMON_ENGLISH_WORDS = new Set([
  'the',
  'be',
  'to',
  'of',
  'and',
  'a',
  'in',
  'that',
  'have',
  'i',
  'it',
  'for',
  'not',
  'on',
  'with',
  'he',
  'as',
  'you',
  'do',
  'at',
  'this',
  'but',
  'his',
  'by',
  'from',
  'they',
  'we',
  'say',
  'her',
  'she',
  'or',
  'an',
  'will',
  'my',
  'one',
  'all',
  'would',
  'there',
  'their',
  'what',
  'so',
  'up',
  'out',
  'if',
  'about',
  'who',
  'get',
  'which',
  'go',
  'me',
]);

export interface LanguageDetectionResult {
  isEnglish: boolean;
  confidence: number;
  reasons: string[];
}

/**
 * Detect if text is primarily English
 */
export function detectEnglish(text: string): LanguageDetectionResult {
  const reasons: string[] = [];
  let score = 0;
  const maxScore = 4;

  // Normalize text
  const normalized = text.toLowerCase();
  const words = normalized
    .match(/[a-z]+/g)
    ?.filter((w) => w.length > 1) || [];

  if (words.length === 0) {
    return {
      isEnglish: false,
      confidence: 0,
      reasons: ['No recognizable words found'],
    };
  }

  // Check 1: Common English word frequency
  const englishWordCount = words.filter((word) =>
    COMMON_ENGLISH_WORDS.has(word)
  ).length;
  const englishWordRatio = englishWordCount / words.length;

  if (englishWordRatio > 0.3) {
    score += 1;
    reasons.push(`${Math.round(englishWordRatio * 100)}% common English words`);
  } else {
    reasons.push(
      `Only ${Math.round(englishWordRatio * 100)}% common English words (expected >30%)`
    );
  }

  // Check 2: Character set - English uses mostly ASCII letters
  const asciiLetters = text.match(/[a-zA-Z]/g)?.length || 0;
  const totalChars = text.replace(/\s/g, '').length;
  const asciiRatio = totalChars > 0 ? asciiLetters / totalChars : 0;

  if (asciiRatio > 0.8) {
    score += 1;
    reasons.push(`${Math.round(asciiRatio * 100)}% ASCII letters`);
  } else {
    reasons.push(
      `Only ${Math.round(asciiRatio * 100)}% ASCII letters (expected >80%)`
    );
  }

  // Check 3: Non-English characters
  const nonEnglishChars = text.match(
    /[À-ÿ\u0400-\u04FF\u4E00-\u9FFF\u3040-\u309F\u30A0-\u30FF\uAC00-\uD7AF]/g
  );
  if (!nonEnglishChars || nonEnglishChars.length < words.length * 0.1) {
    score += 1;
    reasons.push('Minimal non-English characters detected');
  } else {
    reasons.push(
      `Contains ${nonEnglishChars.length} non-English characters (Cyrillic, CJK, etc.)`
    );
  }

  // Check 4: Average word length (English words average 4-5 characters)
  const avgWordLength =
    words.reduce((sum, w) => sum + w.length, 0) / words.length;
  if (avgWordLength >= 3 && avgWordLength <= 6) {
    score += 1;
    reasons.push(`Average word length: ${avgWordLength.toFixed(1)} characters`);
  } else {
    reasons.push(
      `Unusual average word length: ${avgWordLength.toFixed(1)} (expected 3-6)`
    );
  }

  const confidence = score / maxScore;
  const isEnglish = confidence >= 0.5; // At least 2 out of 4 checks pass

  return {
    isEnglish,
    confidence: Math.round(confidence * 100) / 100,
    reasons,
  };
}

/**
 * Get a user-friendly warning message for non-English text
 */
export function getNonEnglishWarning(
  detection: LanguageDetectionResult
): string | null {
  if (detection.isEnglish) {
    return null;
  }

  const mainReason = detection.reasons[0];

  return `This text appears to be primarily non-English (confidence: ${Math.round((1 - detection.confidence) * 100)}%). The AI models are optimized for English text and may provide less accurate feedback for other languages. ${mainReason}`;
}
