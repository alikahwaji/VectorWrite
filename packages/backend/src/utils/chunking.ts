/**
 * Document Chunking Utility
 *
 * Splits long documents into manageable chunks for processing
 * while maintaining context with overlapping boundaries.
 */

import { CHUNKING_CONFIG } from '@vectorwrite/shared';

export interface TextChunk {
  text: string;
  index: number;
  start: number;
  end: number;
  totalChunks: number;
}

export class DocumentChunker {
  /**
   * Split text into overlapping chunks
   *
   * @param text - The full text to chunk
   * @param maxChars - Maximum characters per chunk (default from config)
   * @param overlap - Number of overlapping characters between chunks (default from config)
   * @returns Array of text chunks with metadata
   */
  static chunk(
    text: string,
    maxChars: number = CHUNKING_CONFIG.MAX_CHUNK_CHARS,
    overlap: number = CHUNKING_CONFIG.CHUNK_OVERLAP
  ): TextChunk[] {
    if (text.length <= maxChars) {
      // Text is small enough, return as single chunk
      return [
        {
          text,
          index: 0,
          start: 0,
          end: text.length,
          totalChunks: 1,
        },
      ];
    }

    const chunks: TextChunk[] = [];
    let position = 0;
    let chunkIndex = 0;

    while (position < text.length) {
      const chunkEnd = Math.min(position + maxChars, text.length);

      // Try to break at sentence boundary for better context
      let breakPoint = chunkEnd;

      if (chunkEnd < text.length) {
        // Look for sentence endings near the chunk boundary
        const lookbackStart = Math.max(position, chunkEnd - 200);
        const segment = text.slice(lookbackStart, chunkEnd);
        const sentenceEndings = ['.', '!', '?', '\n'];

        // Find the last sentence ending
        let lastEnding = -1;
        for (const ending of sentenceEndings) {
          const idx = segment.lastIndexOf(ending);
          if (idx > lastEnding) {
            lastEnding = idx;
          }
        }

        if (lastEnding !== -1) {
          breakPoint = lookbackStart + lastEnding + 1;
        }
      }

      const chunkText = text.slice(position, breakPoint);

      chunks.push({
        text: chunkText,
        index: chunkIndex,
        start: position,
        end: breakPoint,
        totalChunks: 0, // Will be updated later
      });

      // Move position forward, accounting for overlap
      position = breakPoint - overlap;

      // Prevent infinite loop if chunk is too small
      if (position <= chunks[chunks.length - 1].start) {
        position = breakPoint;
      }

      chunkIndex++;

      // Safety limit: prevent excessive chunks
      if (chunkIndex >= CHUNKING_CONFIG.MAX_CHUNKS_PER_REQUEST) {
        break;
      }
    }

    // Update totalChunks for all chunks
    const totalChunks = chunks.length;
    chunks.forEach((chunk) => {
      chunk.totalChunks = totalChunks;
    });

    return chunks;
  }

  /**
   * Chunk by sentences instead of characters
   * Useful for sentence-level analysis
   */
  static chunkBySentences(
    text: string,
    maxSentences: number = 10
  ): TextChunk[] {
    const sentences = this.splitIntoSentences(text);

    if (sentences.length <= maxSentences) {
      return [
        {
          text,
          index: 0,
          start: 0,
          end: text.length,
          totalChunks: 1,
        },
      ];
    }

    const chunks: TextChunk[] = [];
    let position = 0;

    for (let i = 0; i < sentences.length; i += maxSentences) {
      const sentenceGroup = sentences.slice(i, i + maxSentences);
      const chunkText = sentenceGroup.join(' ');

      const start = position;
      const end = position + chunkText.length;

      chunks.push({
        text: chunkText,
        index: chunks.length,
        start,
        end,
        totalChunks: 0,
      });

      position = end + 1; // Account for space
    }

    // Update totalChunks
    chunks.forEach((chunk) => {
      chunk.totalChunks = chunks.length;
    });

    return chunks;
  }

  /**
   * Split text into sentences
   */
  private static splitIntoSentences(text: string): string[] {
    // Match sentences ending with . ! ? followed by space or end
    const sentences = text.match(/[^.!?]+[.!?]+/g);
    return sentences || [text];
  }

  /**
   * Merge chunk results back together
   * Handles overlap by deduplicating
   */
  static mergeResults<T extends { chunk: TextChunk; data: any }>(
    results: T[]
  ): any[] {
    // Sort by chunk index
    const sorted = [...results].sort((a, b) => a.chunk.index - b.chunk.index);

    // For now, just return all data
    // In the future, could implement smart deduplication for overlapping regions
    return sorted.map((r) => r.data);
  }

  /**
   * Calculate optimal chunk size based on text length
   */
  static getOptimalChunkSize(textLength: number): {
    chunkSize: number;
    overlap: number;
  } {
    if (textLength <= 1000) {
      return { chunkSize: 1000, overlap: 0 };
    } else if (textLength <= 5000) {
      return { chunkSize: 1000, overlap: 100 };
    } else if (textLength <= 10000) {
      return { chunkSize: 1500, overlap: 150 };
    } else {
      return { chunkSize: 2000, overlap: 200 };
    }
  }

  /**
   * Validate chunk configuration
   */
  static validateConfig(maxChars: number, overlap: number): void {
    if (maxChars <= 0) {
      throw new Error('maxChars must be positive');
    }
    if (overlap < 0) {
      throw new Error('overlap cannot be negative');
    }
    if (overlap >= maxChars) {
      throw new Error('overlap must be less than maxChars');
    }
  }
}
