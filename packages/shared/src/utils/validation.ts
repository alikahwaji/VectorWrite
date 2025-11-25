import { TOKEN_LIMITS } from '../constants/limits';

/**
 * Validation result
 */
export interface ValidationResult {
  valid: boolean;
  reason?: string;
}

/**
 * Validate text input
 */
export function validateText(text: unknown): ValidationResult {
  if (typeof text !== 'string') {
    return { valid: false, reason: 'Input must be a string' };
  }

  if (text.length === 0) {
    return { valid: false, reason: 'Input cannot be empty' };
  }

  if (text.length > TOKEN_LIMITS.INPUT_MAX_CHARS) {
    return {
      valid: false,
      reason: `Input exceeds maximum length of ${TOKEN_LIMITS.INPUT_MAX_CHARS} characters`,
    };
  }

  // Check for binary content
  if (/[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(text)) {
    return { valid: false, reason: 'Input contains invalid characters' };
  }

  return { valid: true };
}

/**
 * Validate sentence input
 */
export function validateSentence(sentence: unknown): ValidationResult {
  if (typeof sentence !== 'string') {
    return { valid: false, reason: 'Sentence must be a string' };
  }

  if (sentence.length === 0) {
    return { valid: false, reason: 'Sentence cannot be empty' };
  }

  if (sentence.length > TOKEN_LIMITS.SENTENCE_MAX_CHARS) {
    return {
      valid: false,
      reason: `Sentence exceeds maximum length of ${TOKEN_LIMITS.SENTENCE_MAX_CHARS} characters`,
    };
  }

  return { valid: true };
}

/**
 * Validate word input
 */
export function validateWord(word: unknown): ValidationResult {
  if (typeof word !== 'string') {
    return { valid: false, reason: 'Word must be a string' };
  }

  if (word.length === 0) {
    return { valid: false, reason: 'Word cannot be empty' };
  }

  if (word.length > TOKEN_LIMITS.WORD_MAX_CHARS) {
    return {
      valid: false,
      reason: `Word exceeds maximum length of ${TOKEN_LIMITS.WORD_MAX_CHARS} characters`,
    };
  }

  // Words should not contain spaces
  if (/\s/.test(word)) {
    return { valid: false, reason: 'Word cannot contain spaces' };
  }

  return { valid: true };
}

/**
 * Validate batch sentences
 */
export function validateBatch(sentences: unknown): ValidationResult {
  if (!Array.isArray(sentences)) {
    return { valid: false, reason: 'Sentences must be an array' };
  }

  if (sentences.length === 0) {
    return { valid: false, reason: 'Sentences array cannot be empty' };
  }

  if (sentences.length > TOKEN_LIMITS.BATCH_MAX_SENTENCES) {
    return {
      valid: false,
      reason: `Batch exceeds maximum of ${TOKEN_LIMITS.BATCH_MAX_SENTENCES} sentences`,
    };
  }

  for (let i = 0; i < sentences.length; i++) {
    const result = validateSentence(sentences[i]);
    if (!result.valid) {
      return { valid: false, reason: `Sentence ${i + 1}: ${result.reason}` };
    }
  }

  return { valid: true };
}

/**
 * Sanitize text input
 */
export function sanitizeText(text: string): string {
  // Remove control characters (except newlines/tabs)
  let clean = text.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');

  // Normalize whitespace
  clean = clean.replace(/\s+/g, ' ').trim();

  // Normalize unicode
  clean = clean.normalize('NFC');

  return clean;
}
