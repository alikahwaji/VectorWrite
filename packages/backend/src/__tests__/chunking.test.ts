/**
 * Unit tests for DocumentChunker
 */

import { describe, it, expect } from 'vitest';
import { DocumentChunker } from '../utils/chunking.js';

describe('DocumentChunker', () => {
  describe('chunk', () => {
    it('should return single chunk for small text', () => {
      const text = 'This is a short text.';
      const chunks = DocumentChunker.chunk(text, 1000);

      expect(chunks).toHaveLength(1);
      expect(chunks[0].text).toBe(text);
      expect(chunks[0].index).toBe(0);
      expect(chunks[0].totalChunks).toBe(1);
    });

    it('should split long text into multiple chunks', () => {
      const text = 'a'.repeat(3000);
      const chunks = DocumentChunker.chunk(text, 1000, 100);

      expect(chunks.length).toBeGreaterThan(1);
    });

    it('should create overlapping chunks', () => {
      const text = 'Sentence one. Sentence two. Sentence three. Sentence four. Sentence five.';
      const chunks = DocumentChunker.chunk(text, 30, 10);

      if (chunks.length > 1) {
        // Check that overlap exists
        const firstChunkEnd = chunks[0].text.slice(-10);
        const secondChunkStart = chunks[1].text.slice(0, 10);

        // There should be some overlap (might not be exact due to sentence boundary breaking)
        expect(chunks[1].start).toBeLessThan(chunks[0].end);
      }
    });

    it('should break at sentence boundaries when possible', () => {
      const text = 'First sentence. Second sentence. Third sentence. Fourth sentence.';
      const chunks = DocumentChunker.chunk(text, 35, 5);

      if (chunks.length > 1) {
        // Chunks should end with sentence-ending punctuation when possible
        const hasProperBreaks = chunks.some((chunk) =>
          /[.!?]\s*$/.test(chunk.text)
        );
        expect(hasProperBreaks).toBe(true);
      }
    });

    it('should include correct metadata in chunks', () => {
      const text = 'a'.repeat(2000);
      const chunks = DocumentChunker.chunk(text, 800, 100);

      chunks.forEach((chunk, index) => {
        expect(chunk.index).toBe(index);
        expect(chunk.start).toBeGreaterThanOrEqual(0);
        expect(chunk.end).toBeLessThanOrEqual(text.length);
        expect(chunk.start).toBeLessThan(chunk.end);
        expect(chunk.totalChunks).toBe(chunks.length);
      });
    });

    it('should respect max chunks limit', () => {
      const text = 'a'.repeat(50000);
      const chunks = DocumentChunker.chunk(text, 500, 50);

      // Should not exceed MAX_CHUNKS_PER_REQUEST (typically 50)
      expect(chunks.length).toBeLessThanOrEqual(50);
    });

    it('should handle text with no sentence boundaries', () => {
      const text = 'a'.repeat(2000);
      const chunks = DocumentChunker.chunk(text, 800, 100);

      expect(chunks.length).toBeGreaterThan(0);
      chunks.forEach((chunk) => {
        expect(chunk.text.length).toBeGreaterThan(0);
      });
    });

    it('should not create infinite loop with small chunks', () => {
      const text = 'a'.repeat(1000);
      const chunks = DocumentChunker.chunk(text, 100, 95); // Very large overlap

      expect(chunks.length).toBeGreaterThan(0);
      expect(chunks.length).toBeLessThan(1000); // Should not create excessive chunks
    });

    it('should handle empty text', () => {
      const chunks = DocumentChunker.chunk('');

      expect(chunks).toHaveLength(1);
      expect(chunks[0].text).toBe('');
    });

    it('should handle text exactly at max size', () => {
      const text = 'a'.repeat(1000);
      const chunks = DocumentChunker.chunk(text, 1000);

      expect(chunks).toHaveLength(1);
      expect(chunks[0].text.length).toBe(1000);
    });
  });

  describe('chunkBySentences', () => {
    it('should return single chunk for few sentences', () => {
      const text = 'One. Two. Three.';
      const chunks = DocumentChunker.chunkBySentences(text, 10);

      expect(chunks).toHaveLength(1);
      expect(chunks[0].text).toBe(text);
    });

    it('should split by sentence count', () => {
      const sentences = Array(25)
        .fill(null)
        .map((_, i) => `Sentence ${i}.`)
        .join(' ');
      const chunks = DocumentChunker.chunkBySentences(sentences, 10);

      expect(chunks.length).toBeGreaterThan(1);
      expect(chunks.length).toBeLessThanOrEqual(3); // 25 sentences / 10 per chunk
    });

    it('should include correct metadata', () => {
      const sentences = Array(25)
        .fill(null)
        .map((_, i) => `Sentence ${i}.`)
        .join(' ');
      const chunks = DocumentChunker.chunkBySentences(sentences, 10);

      chunks.forEach((chunk, index) => {
        expect(chunk.index).toBe(index);
        expect(chunk.totalChunks).toBe(chunks.length);
      });
    });

    it('should handle text with no sentence endings', () => {
      const text = 'This is text without proper endings';
      const chunks = DocumentChunker.chunkBySentences(text, 5);

      expect(chunks).toHaveLength(1);
    });

    it('should handle various sentence endings', () => {
      const text = 'Question? Answer! Statement.';
      const chunks = DocumentChunker.chunkBySentences(text, 5);

      expect(chunks).toHaveLength(1);
      expect(chunks[0].text).toContain('Question');
    });
  });

  describe('mergeResults', () => {
    it('should merge results in order', () => {
      const results = [
        { chunk: { index: 1 } as any, data: 'second' },
        { chunk: { index: 0 } as any, data: 'first' },
        { chunk: { index: 2 } as any, data: 'third' },
      ];

      const merged = DocumentChunker.mergeResults(results);

      expect(merged).toEqual(['first', 'second', 'third']);
    });

    it('should handle single result', () => {
      const results = [{ chunk: { index: 0 } as any, data: 'only' }];

      const merged = DocumentChunker.mergeResults(results);

      expect(merged).toEqual(['only']);
    });

    it('should handle empty results', () => {
      const results: any[] = [];

      const merged = DocumentChunker.mergeResults(results);

      expect(merged).toEqual([]);
    });
  });

  describe('getOptimalChunkSize', () => {
    it('should return no overlap for small texts', () => {
      const config = DocumentChunker.getOptimalChunkSize(500);

      expect(config.chunkSize).toBe(1000);
      expect(config.overlap).toBe(0);
    });

    it('should increase chunk size for longer texts', () => {
      const small = DocumentChunker.getOptimalChunkSize(2000);
      const large = DocumentChunker.getOptimalChunkSize(15000);

      expect(large.chunkSize).toBeGreaterThan(small.chunkSize);
    });

    it('should add overlap for longer texts', () => {
      const config = DocumentChunker.getOptimalChunkSize(8000);

      expect(config.overlap).toBeGreaterThan(0);
    });

    it('should scale overlap with chunk size', () => {
      const medium = DocumentChunker.getOptimalChunkSize(7000);
      const large = DocumentChunker.getOptimalChunkSize(12000);

      expect(large.overlap).toBeGreaterThanOrEqual(medium.overlap);
    });

    it('should return consistent config for edge case sizes', () => {
      const atBoundary = DocumentChunker.getOptimalChunkSize(1000);
      const justOver = DocumentChunker.getOptimalChunkSize(1001);

      expect(justOver.overlap).toBeGreaterThanOrEqual(atBoundary.overlap);
    });
  });

  describe('validateConfig', () => {
    it('should accept valid configuration', () => {
      expect(() => DocumentChunker.validateConfig(1000, 100)).not.toThrow();
    });

    it('should reject zero or negative maxChars', () => {
      expect(() => DocumentChunker.validateConfig(0, 100)).toThrow(
        'maxChars must be positive'
      );
      expect(() => DocumentChunker.validateConfig(-100, 100)).toThrow();
    });

    it('should reject negative overlap', () => {
      expect(() => DocumentChunker.validateConfig(1000, -10)).toThrow(
        'overlap cannot be negative'
      );
    });

    it('should reject overlap >= maxChars', () => {
      expect(() => DocumentChunker.validateConfig(1000, 1000)).toThrow(
        'overlap must be less than maxChars'
      );
      expect(() => DocumentChunker.validateConfig(1000, 1500)).toThrow();
    });

    it('should accept overlap = 0', () => {
      expect(() => DocumentChunker.validateConfig(1000, 0)).not.toThrow();
    });

    it('should accept overlap just under maxChars', () => {
      expect(() => DocumentChunker.validateConfig(1000, 999)).not.toThrow();
    });
  });

  describe('edge cases', () => {
    it('should handle text with only whitespace', () => {
      const text = '     \n\n\t\t   ';
      const chunks = DocumentChunker.chunk(text);

      expect(chunks).toHaveLength(1);
    });

    it('should handle text with unicode characters', () => {
      const text = '你好世界 🌍 Héllo Wörld';
      const chunks = DocumentChunker.chunk(text);

      expect(chunks).toHaveLength(1);
      expect(chunks[0].text).toContain('你好');
      expect(chunks[0].text).toContain('🌍');
    });

    it('should handle text with only punctuation', () => {
      const text = '...!!!???';
      const chunks = DocumentChunker.chunk(text);

      expect(chunks).toHaveLength(1);
    });

    it('should handle very long single sentence', () => {
      const text = 'word '.repeat(1000) + '.';
      const chunks = DocumentChunker.chunk(text, 1000, 100);

      expect(chunks.length).toBeGreaterThan(0);
    });

    it('should handle alternating short and long sentences', () => {
      const text =
        'Short. ' +
        'word '.repeat(100) +
        '. Short again. ' +
        'word '.repeat(100) +
        '.';
      const chunks = DocumentChunker.chunk(text, 200, 50);

      expect(chunks.length).toBeGreaterThan(0);
    });
  });
});
