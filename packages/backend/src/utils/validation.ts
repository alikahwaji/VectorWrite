/**
 * Academic Integrity Validation
 *
 * Blocks prompts that attempt to generate long-form content
 * or bypass academic integrity guardrails.
 */

import { BLOCKED_PATTERNS, MIN_WORD_COUNT } from '@vectorwrite/shared';
import createDOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';

export interface ValidationResult {
  valid: boolean;
  reason?: string;
  blockedPattern?: string;
}

export class PromptValidator {
  /**
   * Validate that a prompt doesn't violate academic integrity rules
   */
  static validatePrompt(prompt: string): ValidationResult {
    // Check for blocked patterns
    for (const pattern of BLOCKED_PATTERNS) {
      if (pattern.test(prompt)) {
        return {
          valid: false,
          reason:
            'This request appears to ask for long-form content generation, which violates academic integrity guidelines.',
          blockedPattern: pattern.source,
        };
      }
    }

    // Check prompt length - suspicious if extremely detailed
    if (prompt.length > 500) {
      return {
        valid: false,
        reason:
          'Prompt is too long. Please keep requests focused and concise.',
      };
    }

    // Check for multiple sentences asking for generation
    const generateKeywords = [
      'write',
      'create',
      'generate',
      'compose',
      'produce',
      'draft',
    ];
    const containsKeywords = generateKeywords.filter((kw) =>
      prompt.toLowerCase().includes(kw)
    );

    if (containsKeywords.length >= 2) {
      return {
        valid: false,
        reason:
          'Request appears to ask for content generation. VectorWrite provides feedback, not content creation.',
      };
    }

    return { valid: true };
  }

  /**
   * Validate sentence for rewriting
   * Ensures it's actually a sentence, not a long-form request
   */
  static validateSentence(text: string): ValidationResult {
    // Must be reasonable sentence length
    if (text.length < 5) {
      return {
        valid: false,
        reason: 'Sentence is too short (minimum 5 characters).',
      };
    }

    if (text.length > 500) {
      return {
        valid: false,
        reason:
          'Input is too long for sentence-level feedback. Please submit one sentence at a time.',
      };
    }

    // Check for multiple sentences
    const sentenceEndings = (text.match(/[.!?]+/g) || []).length;
    if (sentenceEndings > 2) {
      return {
        valid: false,
        reason:
          'Please submit one sentence at a time for focused feedback.',
      };
    }

    // Check for blocked patterns in the sentence itself
    const promptCheck = this.validatePrompt(text);
    if (!promptCheck.valid) {
      return promptCheck;
    }

    return { valid: true };
  }

  /**
   * Sanitize user input
   * Remove potentially harmful or problematic content
   * Uses DOMPurify to prevent XSS and other injection attacks
   */
  static sanitizeInput(text: string): string {
    // Create DOMPurify instance with JSDOM window
    const window = new JSDOM('').window;
    const DOMPurify = createDOMPurify(window as any);

    // Remove HTML/script tags - strip all HTML, keep only text
    let sanitized = DOMPurify.sanitize(text, {
      ALLOWED_TAGS: [], // No HTML tags allowed
      ALLOWED_ATTR: [], // No attributes allowed
      KEEP_CONTENT: true, // Keep text content
    });

    // Remove control characters (except newlines, tabs, carriage returns which are safe)
    // \x00-\x08: NULL to BACKSPACE
    // \x0B: Vertical tab
    // \x0C: Form feed
    // \x0E-\x1F: Shift out to Unit separator
    // \x7F: Delete
    sanitized = sanitized.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');

    // Normalize unicode to prevent homograph attacks and ensure consistent representation
    // NFC = Canonical Decomposition, followed by Canonical Composition
    sanitized = sanitized.normalize('NFC');

    // Trim excessive whitespace but preserve paragraph structure and tabs
    sanitized = sanitized.replace(/ {2,}/g, ' '); // Multiple spaces to single space (preserve tabs)
    sanitized = sanitized.replace(/\n{3,}/g, '\n\n'); // Max 2 consecutive newlines
    sanitized = sanitized.trim();

    return sanitized;
  }

  /**
   * Validate text length is within bounds
   */
  static validateLength(
    text: string,
    min: number,
    max: number
  ): ValidationResult {
    if (text.length < min) {
      return {
        valid: false,
        reason: `Text is too short (minimum ${min} characters).`,
      };
    }

    if (text.length > max) {
      return {
        valid: false,
        reason: `Text is too long (maximum ${max} characters).`,
      };
    }

    return { valid: true };
  }

  /**
   * Validate minimum word count
   * Prevents processing of very short snippets
   */
  static validateWordCount(text: string): ValidationResult {
    const words = text.trim().split(/\s+/).filter((w) => w.length > 0);
    const wordCount = words.length;

    if (wordCount < MIN_WORD_COUNT) {
      return {
        valid: false,
        reason: `Text is too short. Please provide at least ${MIN_WORD_COUNT} words for meaningful analysis. (Current: ${wordCount} words)`,
      };
    }

    return { valid: true };
  }

  /**
   * Check if text appears to be instructional (command-like)
   */
  static isInstructional(text: string): boolean {
    const instructionalPatterns = [
      /^(write|create|generate|make|produce|compose|draft)/i,
      /^(please|can you|could you|would you)\s+(write|create|generate)/i,
      /^(help me|assist me)\s+(write|create|generate)/i,
    ];

    return instructionalPatterns.some((pattern) => pattern.test(text));
  }

  /**
   * Detect if input is likely a sentence vs a command
   */
  static isSentence(text: string): boolean {
    // Commands usually start with verbs in imperative form
    if (this.isInstructional(text)) {
      return false;
    }

    // Sentences should have proper structure
    const hasSubject = /^(the|a|an|this|that|these|those|my|your|our|their|[A-Z])/i.test(
      text
    );
    const hasVerb = /\b(is|are|was|were|has|have|had|do|does|did|can|could|will|would|should)\b/i.test(
      text
    );

    return hasSubject && hasVerb;
  }
}

/**
 * Error class for validation failures
 */
export class ValidationError extends Error {
  constructor(
    message: string,
    public code: string = 'VALIDATION_ERROR'
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

/**
 * Middleware-style validator that throws on failure
 */
export function validateOrThrow(
  result: ValidationResult,
  errorCode: string = 'VALIDATION_ERROR'
): void {
  if (!result.valid) {
    throw new ValidationError(
      result.reason || 'Validation failed',
      errorCode
    );
  }
}
