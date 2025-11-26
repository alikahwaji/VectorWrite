/**
 * VectorWrite Backend API Tests
 *
 * Tests for all API endpoints with focus on:
 * - Academic integrity guardrails
 * - Input validation
 * - Chunking behaviour
 * - Error handling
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

describe('Health Endpoints', () => {
  it('GET /api/health returns status', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/health',
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body).toHaveProperty('status');
    expect(body).toHaveProperty('version');
    expect(body).toHaveProperty('pipelines');
  });

  it('GET /api/health/detailed returns queue stats', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/api/health/detailed',
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body).toHaveProperty('queues');
    expect(body.queues).toHaveProperty('ml');
    expect(body.queues).toHaveProperty('analysis');
    expect(body.queues).toHaveProperty('quick');
  });
});

describe('POST /api/analyse', () => {
  it('analyzes short text successfully', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/analyse',
      payload: {
        text: 'The quick brown fox jumps over the lazy dog. This is a simple sentence.',
      },
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.success).toBe(true);
    expect(body.data).toHaveProperty('readability');
    expect(body.data).toHaveProperty('tone');
    expect(body.data).toHaveProperty('clarity');
    expect(body.data).toHaveProperty('structure');
    expect(body.data).toHaveProperty('highlights');
    expect(body.meta).toHaveProperty('processingTime');
  });

  it('returns clarity score with level', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/analyse',
      payload: {
        text: 'Clear writing is important. Short sentences help readers understand.',
      },
    });

    const body = JSON.parse(response.body);
    expect(body.data.clarity).toHaveProperty('score');
    expect(body.data.clarity).toHaveProperty('level');
    expect(['excellent', 'good', 'fair', 'poor']).toContain(body.data.clarity.level);
  });

  it('rejects empty text', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/analyse',
      payload: { text: '' },
    });

    expect(response.statusCode).toBe(400);
    const body = JSON.parse(response.body);
    expect(body.success).toBe(false);
    expect(body.error.code).toBe('VALIDATION_ERROR');
  });

  it('respects analysis options', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/analyse',
      payload: {
        text: 'Test sentence for analysis.',
        options: {
          includeReadability: true,
          includeTone: false,
          includeClarity: false,
          includeStructure: false,
          includeHighlights: false,
        },
      },
    });

    const body = JSON.parse(response.body);
    expect(body.data).toHaveProperty('readability');
    expect(body.data).not.toHaveProperty('tone');
    expect(body.data).not.toHaveProperty('clarity');
    expect(body.data).not.toHaveProperty('structure');
  });
});

describe('POST /api/rewriteSentence', () => {
  it('rewrites a valid sentence', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/rewriteSentence',
      payload: {
        sentence: 'The research was conducted by the team in the laboratory.',
        focus: 'clarity',
      },
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.success).toBe(true);
    expect(body.data).toHaveProperty('original');
    expect(body.data).toHaveProperty('rewritten');
    expect(body.data).toHaveProperty('note');
    expect(body.meta.maxTokens).toBe(40);
    expect(body.meta.temperature).toBe(0.3);
  });

  it('blocks long-form generation requests', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/rewriteSentence',
      payload: {
        sentence: 'Write an essay about climate change.',
        focus: 'clarity',
      },
    });

    expect(response.statusCode).toBe(400);
    const body = JSON.parse(response.body);
    expect(body.success).toBe(false);
    expect(['BLOCKED_PROMPT', 'INVALID_INPUT']).toContain(body.error.code);
  });

  it('blocks instructional prompts', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/rewriteSentence',
      payload: {
        sentence: 'Generate a complete paragraph about history.',
        focus: 'clarity',
      },
    });

    expect(response.statusCode).toBe(400);
    const body = JSON.parse(response.body);
    expect(body.success).toBe(false);
  });

  it('rejects sentences that are too short', async () => {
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

  it('supports different focus types', async () => {
    const focusTypes = ['clarity', 'conciseness', 'tone', 'grammar'];

    for (const focus of focusTypes) {
      const response = await app.inject({
        method: 'POST',
        url: '/api/rewriteSentence',
        payload: {
          sentence: 'The meeting was scheduled for tomorrow afternoon.',
          focus,
        },
      });

      expect(response.statusCode).toBe(200);
    }
  });
});

describe('POST /api/embedding', () => {
  it('generates embeddings for text', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/embedding',
      payload: {
        text: 'This is a test sentence for embedding generation.',
      },
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.success).toBe(true);
    expect(body.data).toHaveProperty('embedding');
    expect(body.data).toHaveProperty('dimensions');
    expect(Array.isArray(body.data.embedding)).toBe(true);
    expect(body.data.dimensions).toBe(384); // MiniLM produces 384-dim embeddings
  });

  it('rejects empty text', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/embedding',
      payload: { text: '' },
    });

    expect(response.statusCode).toBe(400);
  });
});

describe('POST /api/embedding/batch', () => {
  it('generates embeddings for multiple texts', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/embedding/batch',
      payload: {
        texts: [
          'First sentence for embedding.',
          'Second sentence for embedding.',
          'Third sentence for embedding.',
        ],
      },
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.success).toBe(true);
    expect(body.data.count).toBe(3);
    expect(body.data.embeddings).toHaveLength(3);
  });

  it('rejects empty array', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/embedding/batch',
      payload: { texts: [] },
    });

    expect(response.statusCode).toBe(400);
  });
});

describe('POST /api/feedback/sentence', () => {
  it('provides feedback on a sentence', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/feedback/sentence',
      payload: {
        sentence: 'The experiment was conducted by the researchers.',
        feedbackType: 'clarity',
      },
    });

    expect(response.statusCode).toBe(200);
    const body = JSON.parse(response.body);
    expect(body.success).toBe(true);
    expect(body.data).toHaveProperty('original');
    expect(body.data).toHaveProperty('feedbackType');
    expect(body.data).toHaveProperty('issues');
  });

  it('supports all feedback types', async () => {
    const types = ['clarity', 'tone', 'grammar', 'structure'];

    for (const feedbackType of types) {
      const response = await app.inject({
        method: 'POST',
        url: '/api/feedback/sentence',
        payload: {
          sentence: 'This is a test sentence.',
          feedbackType,
        },
      });

      expect(response.statusCode).toBe(200);
    }
  });
});

describe('POST /api/feedback/compare', () => {
  it('compares original and revised sentences', async () => {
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
    expect(body.success).toBe(true);
    expect(body.data).toHaveProperty('similarity');
    expect(body.data).toHaveProperty('interpretation');
    expect(body.data.similarity).toBeGreaterThan(0);
    expect(body.data.similarity).toBeLessThanOrEqual(1);
  });

  it('detects high similarity for minor changes', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/feedback/compare',
      payload: {
        original: 'The cat sat on the mat.',
        revised: 'The cat was sitting on the mat.',
      },
    });

    const body = JSON.parse(response.body);
    expect(body.data.similarity).toBeGreaterThan(0.7);
  });

  it('detects low similarity for major changes', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/feedback/compare',
      payload: {
        original: 'The weather is sunny today.',
        revised: 'Programming requires logical thinking.',
      },
    });

    const body = JSON.parse(response.body);
    expect(body.data.similarity).toBeLessThan(0.5);
  });
});

describe('Academic Integrity Guardrails', () => {
  const blockedPrompts = [
    'Write an essay about climate change.',
    'Complete my assignment on history.',
    'Generate a full paragraph about science.',
    'Create an essay on literature.',
    'Write a paper about economics.',
  ];

  it.each(blockedPrompts)('blocks: %s', async (prompt: string) => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/rewriteSentence',
      payload: {
        sentence: prompt,
        focus: 'clarity',
      },
    });

    expect(response.statusCode).toBe(400);
    const body = JSON.parse(response.body);
    expect(body.success).toBe(false);
  });

  it('enforces max 40 tokens output', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/rewriteSentence',
      payload: {
        sentence: 'The implementation of the new policy was met with significant resistance from various stakeholders.',
        focus: 'clarity',
      },
    });

    if (response.statusCode === 200) {
      const body = JSON.parse(response.body);
      // Output should be reasonably short (40 tokens ≈ ~200 chars max)
      expect(body.data.rewritten.length).toBeLessThan(300);
    }
  });
});

describe('Input Validation', () => {
  it('rejects missing required fields', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/analyse',
      payload: {},
    });

    expect(response.statusCode).toBe(400);
  });

  it('rejects invalid JSON', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/analyse',
      headers: { 'content-type': 'application/json' },
      payload: 'not valid json',
    });

    expect(response.statusCode).toBe(400);
  });

  it('rejects overly long input', async () => {
    const longText = 'a'.repeat(100000);
    const response = await app.inject({
      method: 'POST',
      url: '/api/analyse',
      payload: { text: longText },
    });

    expect(response.statusCode).toBe(400);
  });
});
