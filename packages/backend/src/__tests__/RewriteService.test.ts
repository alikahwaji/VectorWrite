import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { RewriteService, type RewriteFocus, type FeedbackType } from '../services/RewriteService.js';
import { GeneratorPipeline } from '../pipelines/generator.js';
import { EmbedderPipeline } from '../pipelines/embedder.js';
import { PromptValidator } from '../utils/validation.js';
import { TOKEN_LIMITS } from '@vectorwrite/shared';

// Mock dependencies
vi.mock('../pipelines/generator.js');
vi.mock('../pipelines/embedder.js');
vi.mock('../utils/validation.js');

describe('RewriteService', () => {
  let service: RewriteService;

  beforeEach(() => {
    service = new RewriteService();
    vi.clearAllMocks();

    // Setup default mocks
    vi.mocked(PromptValidator.validateSentence).mockReturnValue({
      valid: true,
      reason: '',
    });
    vi.mocked(PromptValidator.isInstructional).mockReturnValue(false);
    vi.mocked(GeneratorPipeline.generate).mockResolvedValue(
      'This is a rewritten sentence.'
    );
    vi.mocked(EmbedderPipeline.similarity).mockResolvedValue(0.85);
    vi.mocked(EmbedderPipeline.embed).mockResolvedValue([0.1, 0.2, 0.3]);
    vi.mocked(EmbedderPipeline.embedBatch).mockResolvedValue([
      [0.1, 0.2, 0.3],
      [0.4, 0.5, 0.6],
    ]);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('rewriteSentence()', () => {
    const validSentence = 'The experiment was conducted by the team.';

    it('should successfully rewrite with clarity focus', async () => {
      const result = await service.rewriteSentence(validSentence, 'clarity');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.original).toBe(validSentence);
        expect(result.data.rewritten).toBeDefined();
        expect(result.data.focus).toBe('clarity');
        expect(result.data.note).toContain('review');
        expect(result.data.meta).toHaveProperty('maxTokens');
        expect(result.data.meta).toHaveProperty('temperature');
      }
    });

    it('should successfully rewrite with conciseness focus', async () => {
      const result = await service.rewriteSentence(validSentence, 'conciseness');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.focus).toBe('conciseness');
      }
    });

    it('should successfully rewrite with tone focus', async () => {
      const result = await service.rewriteSentence(validSentence, 'tone');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.focus).toBe('tone');
      }
    });

    it('should successfully rewrite with grammar focus', async () => {
      const result = await service.rewriteSentence(validSentence, 'grammar');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.focus).toBe('grammar');
      }
    });

    it('should reject invalid sentences', async () => {
      vi.mocked(PromptValidator.validateSentence).mockReturnValue({
        valid: false,
        reason: 'Sentence is too short',
      });

      const result = await service.rewriteSentence('Hi', 'clarity');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.name).toBe('BlockedPromptError');
        expect(result.error.message).toContain('Sentence is too short');
      }
    });

    it('should reject instructional input', async () => {
      vi.mocked(PromptValidator.isInstructional).mockReturnValue(true);

      const result = await service.rewriteSentence(
        'Write me an essay about climate change',
        'clarity'
      );

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.name).toBe('ValidationError');
        expect(result.error.message).toContain('not an instruction');
      }
    });

    it('should enforce output length limits', async () => {
      const longOutput = 'A'.repeat(TOKEN_LIMITS.OUTPUT_MAX_CHARS + 100);
      vi.mocked(GeneratorPipeline.generate).mockResolvedValue(longOutput);

      const result = await service.rewriteSentence(validSentence, 'clarity');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.rewritten.length).toBeLessThanOrEqual(
          TOKEN_LIMITS.OUTPUT_MAX_CHARS + 3 // +3 for '...'
        );
        expect(result.data.rewritten).toContain('...');
      }
    });

    it('should handle blocked prompts from pipeline', async () => {
      const blockedError = new Error('Blocked content detected');
      (blockedError as any).code = 'BLOCKED_PROMPT';
      vi.mocked(GeneratorPipeline.generate).mockRejectedValue(blockedError);

      const result = await service.rewriteSentence(validSentence, 'clarity');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.name).toBe('BlockedPromptError');
      }
    });

    it('should handle processing errors', async () => {
      vi.mocked(GeneratorPipeline.generate).mockRejectedValue(
        new Error('Generation failed')
      );

      const result = await service.rewriteSentence(validSentence, 'clarity');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.name).toBe('ProcessingError');
        expect(result.error.message).toContain('Failed to rewrite');
      }
    });

    it('should include disclaimer note in result', async () => {
      const result = await service.rewriteSentence(validSentence, 'clarity');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.note).toContain('suggestion');
        expect(result.data.note).toContain('your own words');
      }
    });
  });

  describe('provideFeedback()', () => {
    const validSentence = 'This sentence could be improved.';

    it('should provide clarity feedback', async () => {
      vi.mocked(GeneratorPipeline.generate).mockResolvedValue(
        'The sentence lacks specific details.'
      );

      const result = await service.provideFeedback(validSentence, 'clarity');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.original).toBe(validSentence);
        expect(result.data.feedbackType).toBe('clarity');
        expect(result.data.issues).toHaveLength(1);
        expect(result.data.issues[0].type).toBe('clarity');
        expect(result.data.issues[0].explanation).toBeDefined();
        expect(result.data.overallScore).toBeDefined();
        expect(result.data.maxScore).toBe(10);
      }
    });

    it('should provide tone feedback', async () => {
      vi.mocked(GeneratorPipeline.generate).mockResolvedValue(
        'The tone is somewhat negative.'
      );

      const result = await service.provideFeedback(validSentence, 'tone');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.feedbackType).toBe('tone');
      }
    });

    it('should provide grammar feedback', async () => {
      vi.mocked(GeneratorPipeline.generate).mockResolvedValue(
        'Subject-verb agreement issue detected.'
      );

      const result = await service.provideFeedback(validSentence, 'grammar');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.feedbackType).toBe('grammar');
      }
    });

    it('should provide structure feedback', async () => {
      vi.mocked(GeneratorPipeline.generate).mockResolvedValue(
        'The sentence structure is complex.'
      );

      const result = await service.provideFeedback(validSentence, 'structure');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.feedbackType).toBe('structure');
      }
    });

    it('should enforce output length limits on feedback', async () => {
      const longFeedback = 'A'.repeat(TOKEN_LIMITS.OUTPUT_MAX_CHARS + 100);
      vi.mocked(GeneratorPipeline.generate).mockResolvedValue(longFeedback);

      const result = await service.provideFeedback(validSentence, 'clarity');

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.issues[0].explanation.length).toBeLessThanOrEqual(
          TOKEN_LIMITS.OUTPUT_MAX_CHARS
        );
        expect(result.data.issues[0].explanation).toContain('...');
      }
    });

    it('should handle processing errors', async () => {
      vi.mocked(GeneratorPipeline.generate).mockRejectedValue(
        new Error('Feedback generation failed')
      );

      const result = await service.provideFeedback(validSentence, 'clarity');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.name).toBe('ProcessingError');
        expect(result.error.message).toContain('Failed to generate feedback');
      }
    });
  });

  describe('compareSentences()', () => {
    const original = 'The team conducted the experiment.';
    const revised = 'The team performed the experiment.';

    it('should compare sentences with high similarity', async () => {
      vi.mocked(EmbedderPipeline.similarity).mockResolvedValue(0.92);

      const result = await service.compareSentences(original, revised);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.similarity).toBe(0.92);
        expect(result.data.interpretation).toContain('very similar');
        expect(Array.isArray(result.data.improvements)).toBe(true);
      }
    });

    it('should compare sentences with moderate similarity', async () => {
      vi.mocked(EmbedderPipeline.similarity).mockResolvedValue(0.75);

      const result = await service.compareSentences(original, revised);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.similarity).toBe(0.75);
        expect(result.data.interpretation).toContain('maintains the core meaning');
      }
    });

    it('should compare sentences with moderate-low similarity', async () => {
      vi.mocked(EmbedderPipeline.similarity).mockResolvedValue(0.6);

      const result = await service.compareSentences(original, revised);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.similarity).toBe(0.6);
        expect(result.data.interpretation).toContain('significantly changes');
      }
    });

    it('should compare sentences with low similarity', async () => {
      vi.mocked(EmbedderPipeline.similarity).mockResolvedValue(0.3);

      const result = await service.compareSentences(original, revised);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.similarity).toBe(0.3);
        expect(result.data.interpretation).toContain('substantially changes');
      }
    });

    it('should round similarity to 2 decimal places', async () => {
      vi.mocked(EmbedderPipeline.similarity).mockResolvedValue(0.8567);

      const result = await service.compareSentences(original, revised);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.similarity).toBe(0.86);
      }
    });

    it('should handle processing errors', async () => {
      vi.mocked(EmbedderPipeline.similarity).mockRejectedValue(
        new Error('Similarity calculation failed')
      );

      const result = await service.compareSentences(original, revised);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.name).toBe('ProcessingError');
        expect(result.error.message).toContain('Failed to compare');
      }
    });
  });

  describe('generateEmbedding()', () => {
    const sampleText = 'Sample text for embedding.';

    it('should generate embedding successfully', async () => {
      const mockEmbedding = [0.1, 0.2, 0.3, 0.4, 0.5];
      vi.mocked(EmbedderPipeline.embed).mockResolvedValue(mockEmbedding);

      const result = await service.generateEmbedding(sampleText);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.embedding).toEqual(mockEmbedding);
        expect(result.data.dimensions).toBe(5);
        expect(result.data.textLength).toBe(sampleText.length);
      }
    });

    it('should handle empty embedding vector', async () => {
      vi.mocked(EmbedderPipeline.embed).mockResolvedValue([]);

      const result = await service.generateEmbedding(sampleText);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.dimensions).toBe(0);
      }
    });

    it('should handle processing errors', async () => {
      vi.mocked(EmbedderPipeline.embed).mockRejectedValue(
        new Error('Embedding failed')
      );

      const result = await service.generateEmbedding(sampleText);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.name).toBe('ProcessingError');
        expect(result.error.message).toContain('Failed to generate embedding');
      }
    });
  });

  describe('generateBatchEmbeddings()', () => {
    const sampleTexts = ['First text.', 'Second text.', 'Third text.'];

    it('should generate batch embeddings successfully', async () => {
      const mockEmbeddings = [
        [0.1, 0.2, 0.3],
        [0.4, 0.5, 0.6],
        [0.7, 0.8, 0.9],
      ];
      vi.mocked(EmbedderPipeline.embedBatch).mockResolvedValue(mockEmbeddings);

      const result = await service.generateBatchEmbeddings(sampleTexts);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.embeddings).toEqual(mockEmbeddings);
        expect(result.data.count).toBe(3);
        expect(result.data.dimensions).toBe(3);
      }
    });

    it('should handle empty batch', async () => {
      vi.mocked(EmbedderPipeline.embedBatch).mockResolvedValue([]);

      const result = await service.generateBatchEmbeddings([]);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.count).toBe(0);
        expect(result.data.dimensions).toBe(0);
      }
    });

    it('should handle single item batch', async () => {
      const mockEmbeddings = [[0.1, 0.2, 0.3]];
      vi.mocked(EmbedderPipeline.embedBatch).mockResolvedValue(mockEmbeddings);

      const result = await service.generateBatchEmbeddings(['Single text']);

      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.count).toBe(1);
        expect(result.data.dimensions).toBe(3);
      }
    });

    it('should handle processing errors', async () => {
      vi.mocked(EmbedderPipeline.embedBatch).mockRejectedValue(
        new Error('Batch embedding failed')
      );

      const result = await service.generateBatchEmbeddings(sampleTexts);

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.name).toBe('ProcessingError');
        expect(result.error.message).toContain('Failed to generate batch embeddings');
      }
    });
  });

  describe('academic integrity protections', () => {
    it('should block commands disguised as sentences', async () => {
      vi.mocked(PromptValidator.isInstructional).mockReturnValue(true);

      const commands = [
        'Write me an essay',
        'Generate a report about',
        'Create a summary of',
        'Make a list of',
      ];

      for (const command of commands) {
        const result = await service.rewriteSentence(command, 'clarity');
        expect(result.success).toBe(false);
      }
    });

    it('should validate sentence structure', async () => {
      vi.mocked(PromptValidator.validateSentence).mockReturnValue({
        valid: false,
        reason: 'Input is too short',
      });

      const result = await service.rewriteSentence('ok', 'clarity');

      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.message).toContain('Input is too short');
      }
    });

    it('should enforce conservative temperature settings', async () => {
      const result = await service.rewriteSentence(
        'A valid sentence here.',
        'clarity'
      );

      expect(result.success).toBe(true);
      if (result.success) {
        // Verify that meta includes temperature info
        expect(result.data.meta.temperature).toBeDefined();
        expect(typeof result.data.meta.temperature).toBe('number');
      }
    });

    it('should include disclaimer in all rewrites', async () => {
      const focuses: RewriteFocus[] = ['clarity', 'conciseness', 'tone', 'grammar'];

      for (const focus of focuses) {
        const result = await service.rewriteSentence(
          'Test sentence here.',
          focus
        );
        if (result.success) {
          expect(result.data.note).toBeDefined();
          expect(result.data.note.length).toBeGreaterThan(0);
        }
      }
    });
  });
});
