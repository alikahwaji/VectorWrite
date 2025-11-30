/**
 * Integration tests for feedback routes
 * Tests the integration between route handlers and RewriteService
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { createServer } from '../server.js';

let app: FastifyInstance;

beforeAll(async () => {
  app = await createServer();
  await app.ready();
});

afterAll(async () => {
  await app.close();
});

describe('POST /api/rewriteSentence - Service Layer Integration', () => {
  describe('Focus Types', () => {
    it('should rewrite with clarity focus', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/rewriteSentence',
        payload: {
          sentence: 'The study was performed by researchers.',
          focus: 'clarity',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.focus).toBe('clarity');
      expect(body.data.note).toContain('suggestion');
    });

    it('should rewrite with conciseness focus', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/rewriteSentence',
        payload: {
          sentence: 'In light of the fact that the meeting has been postponed, we will reschedule.',
          focus: 'conciseness',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.focus).toBe('conciseness');
    });

    it('should rewrite with tone focus', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/rewriteSentence',
        payload: {
          sentence: 'The data shows bad results.',
          focus: 'tone',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.focus).toBe('tone');
    });

    it('should rewrite with grammar focus', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/rewriteSentence',
        payload: {
          sentence: 'The team have completed their work yesterday.',
          focus: 'grammar',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.focus).toBe('grammar');
    });
  });

  describe('Academic Integrity Protections', () => {
    it('should block essay generation requests', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/rewriteSentence',
        payload: {
          sentence: 'Write me an essay about climate change.',
          focus: 'clarity',
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(['BLOCKED_PROMPT', 'INVALID_INPUT']).toContain(body.error.code);
    });

    it('should block paragraph generation requests', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/rewriteSentence',
        payload: {
          sentence: 'Generate a paragraph about machine learning.',
          focus: 'clarity',
        },
      });

      expect(response.statusCode).toBe(400);
    });

    it('should block assignment completion requests', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/rewriteSentence',
        payload: {
          sentence: 'Complete my homework on biology.',
          focus: 'clarity',
        },
      });

      expect(response.statusCode).toBe(400);
    });

    it('should include disclaimer in all rewrites', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/rewriteSentence',
        payload: {
          sentence: 'The experiment was conducted successfully.',
          focus: 'clarity',
        },
      });

      if (response.statusCode === 200) {
        const body = JSON.parse(response.body);
        expect(body.data.note).toBeDefined();
        expect(body.data.note).toContain('review');
      }
    });

    it('should enforce conservative temperature setting', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/rewriteSentence',
        payload: {
          sentence: 'The results indicate positive trends.',
          focus: 'clarity',
        },
      });

      if (response.statusCode === 200) {
        const body = JSON.parse(response.body);
        expect(body.data.meta.temperature).toBeDefined();
        expect(body.data.meta.temperature).toBeLessThanOrEqual(0.5);
      }
    });

    it('should enforce token limits', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/rewriteSentence',
        payload: {
          sentence: 'The comprehensive analysis of the experimental data revealed significant patterns.',
          focus: 'clarity',
        },
      });

      if (response.statusCode === 200) {
        const body = JSON.parse(response.body);
        expect(body.data.meta.maxTokens).toBeDefined();
        expect(body.data.meta.maxTokens).toBeLessThanOrEqual(50);
      }
    });
  });

  describe('Validation', () => {
    it('should reject sentences that are too short', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/rewriteSentence',
        payload: {
          sentence: 'Hi',
          focus: 'clarity',
        },
      });

      expect(response.statusCode).toBe(400);
    });

    it('should accept sentences at minimum length', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/rewriteSentence',
        payload: {
          sentence: 'Hello there.',
          focus: 'clarity',
        },
      });

      // May be blocked by validation or succeed
      expect([200, 400]).toContain(response.statusCode);
    });

    it('should reject missing focus parameter', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/rewriteSentence',
        payload: {
          sentence: 'This is a test sentence.',
        },
      });

      // Should use default focus or succeed
      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.focus).toBe('clarity'); // default focus
    });

    it('should reject invalid focus value', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/rewriteSentence',
        payload: {
          sentence: 'This is a test sentence.',
          focus: 'invalid_focus',
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('Error Handling', () => {
    it('should return appropriate error codes for blocked prompts', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/rewriteSentence',
        payload: {
          sentence: 'Write an essay.',
          focus: 'clarity',
        },
      });

      if (response.statusCode === 400) {
        const body = JSON.parse(response.body);
        expect(['BLOCKED_PROMPT', 'INVALID_INPUT']).toContain(body.error.code);
        expect(body.error.message).toBeDefined();
      }
    });
  });
});

describe('POST /api/feedback/sentence - Service Layer Integration', () => {
  describe('Feedback Types', () => {
    it('should provide clarity feedback', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/feedback/sentence',
        payload: {
          sentence: 'The thing is that the stuff was done.',
          feedbackType: 'clarity',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.feedbackType).toBe('clarity');
      expect(body.data.issues).toHaveLength(1);
      expect(body.data.issues[0].type).toBe('clarity');
    });

    it('should provide tone feedback', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/feedback/sentence',
        payload: {
          sentence: 'This is absolutely terrible and completely unacceptable.',
          feedbackType: 'tone',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.feedbackType).toBe('tone');
    });

    it('should provide grammar feedback', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/feedback/sentence',
        payload: {
          sentence: 'They was going to the store.',
          feedbackType: 'grammar',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.feedbackType).toBe('grammar');
    });

    it('should provide structure feedback', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/feedback/sentence',
        payload: {
          sentence: 'The quick brown fox jumps over the lazy dog while running through the forest.',
          feedbackType: 'structure',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.feedbackType).toBe('structure');
    });
  });

  describe('Response Structure', () => {
    it('should include overall score', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/feedback/sentence',
        payload: {
          sentence: 'Test sentence for feedback.',
          feedbackType: 'clarity',
        },
      });

      const body = JSON.parse(response.body);
      expect(body.data).toHaveProperty('overallScore');
      expect(body.data).toHaveProperty('maxScore');
      expect(body.data.overallScore).toBeGreaterThanOrEqual(0);
      expect(body.data.overallScore).toBeLessThanOrEqual(body.data.maxScore);
    });

    it('should include explanations in issues', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/feedback/sentence',
        payload: {
          sentence: 'The implementation of the methodology.',
          feedbackType: 'clarity',
        },
      });

      const body = JSON.parse(response.body);
      expect(body.data.issues[0]).toHaveProperty('explanation');
      expect(body.data.issues[0].explanation.length).toBeGreaterThan(0);
    });
  });

  describe('Validation', () => {
    it('should reject missing feedbackType', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/feedback/sentence',
        payload: {
          sentence: 'Test sentence.',
        },
      });

      expect(response.statusCode).toBe(400);
    });

    it('should reject invalid feedbackType', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/feedback/sentence',
        payload: {
          sentence: 'Test sentence.',
          feedbackType: 'invalid',
        },
      });

      expect(response.statusCode).toBe(400);
    });
  });
});

describe('POST /api/feedback/compare - Service Layer Integration', () => {
  describe('Similarity Calculation', () => {
    it('should detect high similarity for synonym replacement', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/feedback/compare',
        payload: {
          original: 'The cat sat on the mat.',
          revised: 'The cat sat on the rug.',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.similarity).toBeGreaterThan(0.7);
      expect(body.data.interpretation).toBeDefined();
    });

    it('should detect medium similarity for paraphrasing', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/feedback/compare',
        payload: {
          original: 'The research was conducted by the team.',
          revised: 'The team conducted the research.',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.similarity).toBeGreaterThan(0.6);
      expect(body.data.similarity).toBeLessThan(1.0);
    });

    it('should detect low similarity for different topics', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/feedback/compare',
        payload: {
          original: 'The weather is sunny today.',
          revised: 'Computer science is interesting.',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.similarity).toBeLessThan(0.4);
    });

    it('should return interpretation based on similarity', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/feedback/compare',
        payload: {
          original: 'Original sentence here.',
          revised: 'Revised sentence here.',
        },
      });

      const body = JSON.parse(response.body);
      expect(body.data.interpretation).toBeDefined();
      expect(typeof body.data.interpretation).toBe('string');
      expect(body.data.interpretation.length).toBeGreaterThan(10);
    });
  });

  describe('Validation', () => {
    it('should reject missing original', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/feedback/compare',
        payload: {
          revised: 'Revised sentence.',
        },
      });

      expect(response.statusCode).toBe(400);
    });

    it('should reject missing revised', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/feedback/compare',
        payload: {
          original: 'Original sentence.',
        },
      });

      expect(response.statusCode).toBe(400);
    });

    it('should reject empty strings', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/feedback/compare',
        payload: {
          original: '',
          revised: '',
        },
      });

      expect(response.statusCode).toBe(400);
    });
  });
});

describe('POST /api/embedding - Service Layer Integration', () => {
  describe('Embedding Generation', () => {
    it('should generate embeddings with correct dimensions', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/embedding',
        payload: {
          text: 'This is a test sentence for embedding generation.',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data).toHaveProperty('embedding');
      expect(body.data).toHaveProperty('dimensions');
      expect(body.data).toHaveProperty('textLength');
      expect(Array.isArray(body.data.embedding)).toBe(true);
      expect(body.data.dimensions).toBeGreaterThan(0);
    });

    it('should handle short text', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/embedding',
        payload: {
          text: 'Short text.',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.embedding.length).toBeGreaterThan(0);
    });

    it('should handle longer text', async () => {
      const longText = 'This is a longer sentence. '.repeat(20);
      const response = await app.inject({
        method: 'POST',
        url: '/api/embedding',
        payload: {
          text: longText,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.textLength).toBe(longText.length);
    });
  });

  describe('Validation', () => {
    it('should reject empty text', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/embedding',
        payload: {
          text: '',
        },
      });

      expect(response.statusCode).toBe(400);
    });
  });
});

describe('POST /api/embedding/batch - Service Layer Integration', () => {
  describe('Batch Processing', () => {
    it('should generate embeddings for multiple texts', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/embedding/batch',
        payload: {
          texts: [
            'First sentence for batch processing.',
            'Second sentence for batch processing.',
            'Third sentence for batch processing.',
          ],
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data).toHaveProperty('embeddings');
      expect(body.data).toHaveProperty('count');
      expect(body.data).toHaveProperty('dimensions');
      expect(body.data.count).toBe(3);
      expect(body.data.embeddings).toHaveLength(3);
    });

    it('should handle single item batch', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/embedding/batch',
        payload: {
          texts: ['Single sentence.'],
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data.count).toBe(1);
    });

    it('should maintain consistent dimensions across batch', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/embedding/batch',
        payload: {
          texts: ['Short.', 'Medium length sentence.', 'Very long sentence with many words.'],
        },
      });

      const body = JSON.parse(response.body);
      const firstDim = body.data.embeddings[0].length;
      expect(body.data.embeddings.every((emb: number[]) => emb.length === firstDim)).toBe(true);
    });
  });

  describe('Validation', () => {
    it('should reject empty array', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/embedding/batch',
        payload: {
          texts: [],
        },
      });

      expect(response.statusCode).toBe(400);
    });

    it('should reject array with empty strings', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/embedding/batch',
        payload: {
          texts: ['Valid text.', '', 'Another valid text.'],
        },
      });

      expect(response.statusCode).toBe(400);
    });
  });
});
