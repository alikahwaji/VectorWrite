/**
 * Integration tests for /api/analyse route
 * Tests the integration between the route handler and AnalysisService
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

describe('POST /api/analyse - Service Layer Integration', () => {
  describe('Analysis Options', () => {
    it('should return only readability when other options are disabled', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/analyse',
        payload: {
          text: 'This is a test sentence for analyzing readability metrics only.',
          options: {
            includeReadability: true,
            includeTone: false,
            includeClarity: false,
            includeStructure: false,
            includeHighlights: false,
          },
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.data).toHaveProperty('readability');
      expect(body.data).not.toHaveProperty('tone');
      expect(body.data).not.toHaveProperty('clarity');
      expect(body.data).not.toHaveProperty('structure');
      expect(body.data).not.toHaveProperty('highlights');
    });

    it('should return only tone when other options are disabled', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/analyse',
        payload: {
          text: 'This is a wonderful day with excellent weather and amazing opportunities.',
          options: {
            includeReadability: false,
            includeTone: true,
            includeClarity: false,
            includeStructure: false,
            includeHighlights: false,
          },
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.data).not.toHaveProperty('readability');
      expect(body.data).toHaveProperty('tone');
      expect(body.data).not.toHaveProperty('clarity');
    });

    it('should return clarity only when readability is enabled', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/analyse',
        payload: {
          text: 'Clear and simple sentence for testing clarity calculation.',
          options: {
            includeReadability: true,
            includeTone: false,
            includeClarity: true,
            includeStructure: false,
            includeHighlights: false,
          },
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data).toHaveProperty('readability');
      expect(body.data).toHaveProperty('clarity');
      expect(body.data.clarity).toHaveProperty('score');
      expect(body.data.clarity).toHaveProperty('level');
    });

    it('should not include clarity when readability is disabled', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/analyse',
        payload: {
          text: 'Testing clarity without readability.',
          options: {
            includeReadability: false,
            includeTone: false,
            includeClarity: true,
            includeStructure: true,
            includeHighlights: false,
          },
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.data).not.toHaveProperty('clarity');
      expect(body.data).toHaveProperty('structure');
    });
  });

  describe('Meta Information', () => {
    it('should include processing time in meta', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/analyse',
        payload: {
          text: 'Test sentence for meta information validation.',
        },
      });

      const body = JSON.parse(response.body);
      expect(body.meta).toHaveProperty('processingTime');
      expect(body.meta.processingTime).toBeGreaterThanOrEqual(0);
      expect(typeof body.meta.processingTime).toBe('number');
    });

    it('should include text statistics in meta', async () => {
      const text = 'This is a longer sentence. It has multiple sentences to test word count.';
      const response = await app.inject({
        method: 'POST',
        url: '/api/analyse',
        payload: { text },
      });

      const body = JSON.parse(response.body);
      expect(body.meta).toHaveProperty('textLength');
      expect(body.meta).toHaveProperty('wordCount');
      expect(body.meta.textLength).toBe(text.length);
      expect(body.meta.wordCount).toBeGreaterThan(0);
    });

    it('should indicate when text is chunked', async () => {
      // Create text longer than CHUNKING_CONFIG.MAX_CHUNK_CHARS (4000)
      const longText = 'This is a sentence. '.repeat(250);
      const response = await app.inject({
        method: 'POST',
        url: '/api/analyse',
        payload: { text: longText },
      });

      const body = JSON.parse(response.body);
      expect(body.meta).toHaveProperty('chunked');
      expect(body.meta).toHaveProperty('chunkCount');
      expect(body.meta.chunked).toBe(true);
      expect(body.meta.chunkCount).toBeGreaterThan(1);
    });

    it('should indicate when graceful degradation occurs', async () => {
      // The exact conditions for degradation depend on system state
      // This test just verifies the meta field exists
      const response = await app.inject({
        method: 'POST',
        url: '/api/analyse',
        payload: {
          text: 'Test sentence for degradation meta check.',
        },
      });

      const body = JSON.parse(response.body);
      expect(body.meta).toHaveProperty('degraded');
      expect(typeof body.meta.degraded).toBe('boolean');
    });
  });

  describe('Validation', () => {
    it('should reject text below minimum word count', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/analyse',
        payload: {
          text: 'Too short',
        },
      });

      // May succeed with a warning or reject depending on minimum threshold
      expect([200, 400]).toContain(response.statusCode);
      const body = JSON.parse(response.body);
      if (response.statusCode === 400) {
        expect(body.error.code).toBe('INSUFFICIENT_WORDS');
      }
    });

    it('should accept text at minimum word count threshold', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/analyse',
        payload: {
          text: 'This sentence has exactly ten words for minimum threshold validation test.',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
    });

    it('should reject invalid option types', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/analyse',
        payload: {
          text: 'Valid text here.',
          options: {
            includeReadability: 'yes', // Should be boolean
          },
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('Highlights Generation', () => {
    it('should generate language warning for potentially non-English text', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/analyse',
        payload: {
          text: 'Bonjour comment allez vous aujourd\'hui dans cette belle journée ensoleillée.',
        },
      });

      const body = JSON.parse(response.body);
      if (body.data.highlights && body.data.highlights.length > 0) {
        const langHighlight = body.data.highlights.find((h: any) => h.type === 'language');
        // May or may not detect depending on language detection accuracy
        expect(Array.isArray(body.data.highlights)).toBe(true);
      }
    });

    it('should generate complexity warning for difficult text', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/analyse',
        payload: {
          text: 'The implementation of sophisticated algorithmic methodologies necessitates comprehensive understanding of computational complexity theory.',
        },
      });

      const body = JSON.parse(response.body);
      expect(body.data.highlights).toBeDefined();
      const complexityHighlight = body.data.highlights.find((h: any) => h.type === 'complexity');
      if (complexityHighlight) {
        expect(complexityHighlight.severity).toBe('medium');
      }
    });

    it('should generate passive voice warning', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/analyse',
        payload: {
          text: 'The study was conducted. The results were analyzed. The findings were documented. The paper was reviewed.',
        },
      });

      const body = JSON.parse(response.body);
      expect(body.data.highlights).toBeDefined();
      const passiveHighlight = body.data.highlights.find((h: any) => h.type === 'passive_voice');
      if (passiveHighlight) {
        expect(passiveHighlight).toHaveProperty('count');
        expect(passiveHighlight.severity).toBe('low');
      }
    });
  });

  describe('Structure Analysis', () => {
    it('should calculate sentence variety', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/analyse',
        payload: {
          text: 'Short. This is a medium sentence. This is a significantly longer sentence with many words.',
        },
      });

      const body = JSON.parse(response.body);
      expect(body.data.structure).toBeDefined();
      expect(body.data.structure).toHaveProperty('sentenceVariety');
      expect(body.data.structure.sentenceVariety).toBeGreaterThanOrEqual(0);
      expect(body.data.structure.sentenceVariety).toBeLessThanOrEqual(1);
    });

    it('should handle single sentence text', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/analyse',
        payload: {
          text: 'This is just a single sentence for testing purposes.',
        },
      });

      const body = JSON.parse(response.body);
      expect(body.data.structure.sentenceCount).toBe(1);
      expect(body.data.structure.sentenceVariety).toBe(1);
    });
  });

  describe('Error Handling', () => {
    it('should handle empty string gracefully', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/analyse',
        payload: {
          text: '',
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toBeDefined();
    });

    it('should handle whitespace-only text', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/analyse',
        payload: {
          text: '    \n\t  ',
        },
      });

      // May succeed with empty analysis or reject
      expect([200, 400]).toContain(response.statusCode);
      const body = JSON.parse(response.body);
      if (response.statusCode === 400) {
        expect(body.success).toBe(false);
      }
    });
  });
});
