/**
 * Unit tests for ToneAggregator service
 */

import { describe, it, expect } from 'vitest';
import { ToneAggregator, type ChunkToneResult } from '../services/ToneAggregator.js';
import type { TextChunk } from '../utils/chunking.js';

describe('ToneAggregator', () => {
  const aggregator = new ToneAggregator();

  describe('aggregate', () => {
    it('should return unknown tone for empty input', () => {
      const result = aggregator.aggregate([]);

      expect(result.primary).toBe('unknown');
      expect(result.confidence).toBe(0);
      expect(result.breakdown).toEqual({});
    });

    it('should aggregate tone from single chunk', () => {
      const chunkResults: ChunkToneResult[] = [
        {
          chunk: {
            text: 'This is a formal document.',
            start: 0,
            end: 25,
            index: 0,
          } as TextChunk,
          labels: [
            { label: 'formal', score: 0.8 },
            { label: 'neutral', score: 0.15 },
          ],
        },
      ];

      const result = aggregator.aggregate(chunkResults);

      expect(result.primary).toBe('formal');
      expect(result.confidence).toBeCloseTo(0.8);
      expect(result.breakdown.formal).toBeCloseTo(0.8);
      expect(result.breakdown.neutral).toBeCloseTo(0.15);
    });

    it('should weight chunks by text length', () => {
      const chunkResults: ChunkToneResult[] = [
        {
          chunk: {
            text: 'Short.',
            start: 0,
            end: 6,
            index: 0,
          } as TextChunk,
          labels: [{ label: 'casual', score: 1.0 }],
        },
        {
          chunk: {
            text: 'This is a much longer formal sentence with more words.',
            start: 7,
            end: 61,
            index: 1,
          } as TextChunk,
          labels: [{ label: 'formal', score: 1.0 }],
        },
      ];

      const result = aggregator.aggregate(chunkResults);

      // Formal should win because its chunk is much longer
      expect(result.primary).toBe('formal');
      expect(result.confidence).toBeGreaterThan(0.8);
    });

    it('should aggregate multiple tone labels across chunks', () => {
      const chunkResults: ChunkToneResult[] = [
        {
          chunk: {
            text: 'Chunk one.',
            start: 0,
            end: 10,
            index: 0,
          } as TextChunk,
          labels: [
            { label: 'formal', score: 0.7 },
            { label: 'neutral', score: 0.3 },
          ],
        },
        {
          chunk: {
            text: 'Chunk two.',
            start: 11,
            end: 21,
            index: 1,
          } as TextChunk,
          labels: [
            { label: 'formal', score: 0.6 },
            { label: 'analytical', score: 0.4 },
          ],
        },
      ];

      const result = aggregator.aggregate(chunkResults);

      expect(result.primary).toBe('formal');
      expect(result.breakdown).toHaveProperty('formal');
      expect(result.breakdown).toHaveProperty('neutral');
      expect(result.breakdown).toHaveProperty('analytical');
    });

    it('should handle chunks with equal length', () => {
      const chunkResults: ChunkToneResult[] = [
        {
          chunk: {
            text: 'First.',
            start: 0,
            end: 6,
            index: 0,
          } as TextChunk,
          labels: [{ label: 'casual', score: 0.9 }],
        },
        {
          chunk: {
            text: 'Second',
            start: 7,
            end: 13,
            index: 1,
          } as TextChunk,
          labels: [{ label: 'formal', score: 0.8 }],
        },
      ];

      const result = aggregator.aggregate(chunkResults);

      // Casual should win with slightly higher score
      expect(result.primary).toBe('casual');
    });
  });

  describe('fromSingleClassification', () => {
    it('should return unknown for empty labels', () => {
      const result = aggregator.fromSingleClassification([]);

      expect(result.primary).toBe('unknown');
      expect(result.confidence).toBe(0);
      expect(result.breakdown).toEqual({});
    });

    it('should convert single classification to ToneResult', () => {
      const labels = [
        { label: 'formal', score: 0.85 },
        { label: 'neutral', score: 0.1 },
        { label: 'analytical', score: 0.05 },
      ];

      const result = aggregator.fromSingleClassification(labels);

      expect(result.primary).toBe('formal');
      expect(result.confidence).toBe(0.85);
      expect(result.breakdown).toEqual({
        formal: 0.85,
        neutral: 0.1,
        analytical: 0.05,
      });
    });

    it('should handle single label', () => {
      const labels = [{ label: 'casual', score: 0.95 }];

      const result = aggregator.fromSingleClassification(labels);

      expect(result.primary).toBe('casual');
      expect(result.confidence).toBe(0.95);
      expect(result.breakdown).toEqual({ casual: 0.95 });
    });
  });
});
