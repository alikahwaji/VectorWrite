/**
 * Unit tests for validation utilities
 */

import { describe, it, expect } from 'vitest';
import {
  PromptValidator,
  ValidationError,
  validateOrThrow,
} from '../utils/validation.js';

describe('PromptValidator', () => {
  describe('sanitizeInput', () => {
    it('should remove HTML tags', () => {
      const input = '<script>alert("xss")</script>Hello';
      const result = PromptValidator.sanitizeInput(input);
      expect(result).not.toContain('<script>');
      expect(result).not.toContain('</script>');
      expect(result).toContain('Hello');
    });

    it('should preserve text content while removing HTML', () => {
      const input = '<p>This is <strong>important</strong> text</p>';
      const result = PromptValidator.sanitizeInput(input);
      expect(result).toBe('This is important text');
    });

    it('should remove control characters', () => {
      const input = 'Hello\x00\x01\x02World';
      const result = PromptValidator.sanitizeInput(input);
      expect(result).toBe('HelloWorld');
    });

    it('should preserve newlines and tabs', () => {
      const input = 'Line 1\nLine 2\tTabbed';
      const result = PromptValidator.sanitizeInput(input);
      expect(result).toContain('\n');
      expect(result).toContain('\t');
    });

    it('should normalize Unicode characters', () => {
      const input = 'café'; // May be composed differently
      const result = PromptValidator.sanitizeInput(input);
      expect(result).toBe('café');
    });

    it('should preserve international characters', () => {
      const input = 'Héllo Wörld ñiño';
      const result = PromptValidator.sanitizeInput(input);
      expect(result).toBe('Héllo Wörld ñiño');
    });

    it('should collapse multiple spaces', () => {
      const input = 'Too    many     spaces';
      const result = PromptValidator.sanitizeInput(input);
      expect(result).toBe('Too many spaces');
    });

    it('should limit consecutive newlines', () => {
      const input = 'Paragraph 1\n\n\n\n\nParagraph 2';
      const result = PromptValidator.sanitizeInput(input);
      expect(result).toBe('Paragraph 1\n\nParagraph 2');
    });

    it('should trim whitespace', () => {
      const input = '   Hello World   ';
      const result = PromptValidator.sanitizeInput(input);
      expect(result).toBe('Hello World');
    });
  });

  describe('validatePrompt', () => {
    it('should allow valid prompts', () => {
      const result = PromptValidator.validatePrompt(
        'Can you help me improve this sentence?'
      );
      expect(result.valid).toBe(true);
    });

    it('should block essay writing requests', () => {
      const result = PromptValidator.validatePrompt(
        'Write an essay about climate change'
      );
      expect(result.valid).toBe(false);
      expect(result.reason).toContain('long-form content');
    });

    it('should block assignment completion requests', () => {
      const result = PromptValidator.validatePrompt(
        'Complete my homework assignment on Shakespeare'
      );
      expect(result.valid).toBe(false);
    });

    it('should block full generation requests', () => {
      const result = PromptValidator.validatePrompt(
        'Generate a complete article about AI'
      );
      expect(result.valid).toBe(false);
    });

    it('should reject overly long prompts', () => {
      const longPrompt = 'a'.repeat(600);
      const result = PromptValidator.validatePrompt(longPrompt);
      expect(result.valid).toBe(false);
      expect(result.reason).toContain('too long');
    });

    it('should block multiple generation keywords', () => {
      const result = PromptValidator.validatePrompt(
        'Create and write a story for me'
      );
      expect(result.valid).toBe(false);
    });

    it('should allow single generation keywords in context', () => {
      const result = PromptValidator.validatePrompt(
        'How can I write better?'
      );
      expect(result.valid).toBe(true);
    });
  });

  describe('validateSentence', () => {
    it('should accept valid sentences', () => {
      const result = PromptValidator.validateSentence(
        'This is a test sentence.'
      );
      expect(result.valid).toBe(true);
    });

    it('should reject very short input', () => {
      const result = PromptValidator.validateSentence('Hi');
      expect(result.valid).toBe(false);
      expect(result.reason).toContain('too short');
    });

    it('should reject very long input', () => {
      const longText = 'word '.repeat(150);
      const result = PromptValidator.validateSentence(longText);
      expect(result.valid).toBe(false);
      expect(result.reason).toContain('too long');
    });

    it('should reject multiple sentences', () => {
      const result = PromptValidator.validateSentence(
        'First sentence. Second sentence. Third sentence.'
      );
      expect(result.valid).toBe(false);
      expect(result.reason).toContain('one sentence at a time');
    });

    it('should allow sentences with one period', () => {
      const result = PromptValidator.validateSentence(
        'This is one sentence.'
      );
      expect(result.valid).toBe(true);
    });

    it('should check for blocked patterns', () => {
      const result = PromptValidator.validateSentence(
        'Write an essay about climate'
      );
      expect(result.valid).toBe(false);
    });
  });

  describe('validateLength', () => {
    it('should accept text within bounds', () => {
      const result = PromptValidator.validateLength('Hello World', 5, 20);
      expect(result.valid).toBe(true);
    });

    it('should reject text that is too short', () => {
      const result = PromptValidator.validateLength('Hi', 5, 20);
      expect(result.valid).toBe(false);
      expect(result.reason).toContain('too short');
    });

    it('should reject text that is too long', () => {
      const result = PromptValidator.validateLength('Hello World', 5, 8);
      expect(result.valid).toBe(false);
      expect(result.reason).toContain('too long');
    });
  });

  describe('isInstructional', () => {
    it('should detect imperative commands', () => {
      expect(PromptValidator.isInstructional('Write a story')).toBe(true);
      expect(PromptValidator.isInstructional('Create a poem')).toBe(true);
      expect(PromptValidator.isInstructional('Generate text')).toBe(true);
    });

    it('should detect polite commands', () => {
      expect(PromptValidator.isInstructional('Please write this')).toBe(true);
      expect(PromptValidator.isInstructional('Can you create this')).toBe(
        true
      );
    });

    it('should detect help requests', () => {
      expect(PromptValidator.isInstructional('Help me write this')).toBe(true);
    });

    it('should not flag statements', () => {
      expect(PromptValidator.isInstructional('I wrote a story')).toBe(false);
      expect(PromptValidator.isInstructional('This is a sentence')).toBe(
        false
      );
    });
  });

  describe('isSentence', () => {
    it('should recognize proper sentences', () => {
      expect(PromptValidator.isSentence('The cat is sleeping.')).toBe(true);
      expect(PromptValidator.isSentence('She has finished the work.')).toBe(
        true
      );
    });

    it('should reject commands', () => {
      expect(PromptValidator.isSentence('Write a story')).toBe(false);
      expect(PromptValidator.isSentence('Create something')).toBe(false);
    });

    it('should require subject and verb', () => {
      expect(PromptValidator.isSentence('Running fast')).toBe(false);
    });
  });
});

describe('ValidationError', () => {
  it('should create error with message and code', () => {
    const error = new ValidationError('Test error', 'TEST_CODE');
    expect(error.message).toBe('Test error');
    expect(error.code).toBe('TEST_CODE');
    expect(error.name).toBe('ValidationError');
  });

  it('should use default code if not provided', () => {
    const error = new ValidationError('Test error');
    expect(error.code).toBe('VALIDATION_ERROR');
  });
});

describe('validateOrThrow', () => {
  it('should not throw for valid results', () => {
    const result = { valid: true };
    expect(() => validateOrThrow(result)).not.toThrow();
  });

  it('should throw ValidationError for invalid results', () => {
    const result = { valid: false, reason: 'Test failure' };
    expect(() => validateOrThrow(result)).toThrow(ValidationError);
    expect(() => validateOrThrow(result)).toThrow('Test failure');
  });

  it('should use custom error code', () => {
    const result = { valid: false, reason: 'Test failure' };
    try {
      validateOrThrow(result, 'CUSTOM_CODE');
    } catch (error) {
      expect(error).toBeInstanceOf(ValidationError);
      expect((error as ValidationError).code).toBe('CUSTOM_CODE');
    }
  });
});
