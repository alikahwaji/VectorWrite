# Backend Design

## Overview

The Node.js backend uses Transformers.js to run ML models locally. It exposes a REST API consumed by the Tauri frontend.

## Pipeline Architecture

### 1. Text Classification Pipeline

```typescript
// packages/backend/src/pipelines/classifier.ts
import { pipeline, Pipeline } from '@xenova/transformers';

export class ClassifierPipeline {
  private static instance: Pipeline | null = null;
  private static loading: Promise<Pipeline> | null = null;

  static async getInstance(): Promise<Pipeline> {
    if (this.instance) return this.instance;
    
    if (!this.loading) {
      this.loading = pipeline('text-classification', 'Xenova/distilbert-base-uncased-finetuned-sst-2-english', {
        cache_dir: './models',
        local_files_only: false, // First run downloads, then uses cache
      });
    }
    
    this.instance = await this.loading;
    return this.instance;
  }

  static async classify(text: string): Promise<ClassificationResult> {
    const classifier = await this.getInstance();
    const result = await classifier(text, { topk: 3 });
    return {
      labels: result.map((r: any) => ({
        label: r.label,
        score: r.score,
      })),
    };
  }
}
```

### 2. Text2Text Generation Pipeline (T5-small)

```typescript
// packages/backend/src/pipelines/generator.ts
import { pipeline, Pipeline } from '@xenova/transformers';
import { TOKEN_LIMITS } from '../config/limits';

export class GeneratorPipeline {
  private static instance: Pipeline | null = null;
  private static loading: Promise<Pipeline> | null = null;

  static async getInstance(): Promise<Pipeline> {
    if (this.instance) return this.instance;
    
    if (!this.loading) {
      this.loading = pipeline('text2text-generation', 'Xenova/t5-small', {
        cache_dir: './models',
      });
    }
    
    this.instance = await this.loading;
    return this.instance;
  }

  /**
   * Generate short feedback/suggestions
   * STRICT: Max 50 tokens output to prevent essay generation
   */
  static async generate(prompt: string): Promise<string> {
    const generator = await this.getInstance();
    
    // Enforce input token limit
    const truncatedPrompt = this.truncateToTokenLimit(prompt, TOKEN_LIMITS.INPUT_MAX);
    
    const result = await generator(truncatedPrompt, {
      max_new_tokens: TOKEN_LIMITS.OUTPUT_MAX, // 50 tokens max
      min_length: 5,
      do_sample: false, // Deterministic output
      num_beams: 2,
    });
    
    return result[0].generated_text;
  }

  private static truncateToTokenLimit(text: string, limit: number): string {
    // Simple word-based approximation (refine with actual tokenizer)
    const words = text.split(/\s+/);
    if (words.length <= limit) return text;
    return words.slice(0, limit).join(' ');
  }
}
```

### 3. Feature Extraction Pipeline (Embeddings)

```typescript
// packages/backend/src/pipelines/embedder.ts
import { pipeline, Pipeline } from '@xenova/transformers';

export class EmbedderPipeline {
  private static instance: Pipeline | null = null;
  private static loading: Promise<Pipeline> | null = null;

  static async getInstance(): Promise<Pipeline> {
    if (this.instance) return this.instance;
    
    if (!this.loading) {
      this.loading = pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2', {
        cache_dir: './models',
      });
    }
    
    this.instance = await this.loading;
    return this.instance;
  }

  /**
   * Generate embeddings for semantic similarity
   */
  static async embed(text: string): Promise<number[]> {
    const embedder = await this.getInstance();
    const result = await embedder(text, {
      pooling: 'mean',
      normalize: true,
    });
    return Array.from(result.data);
  }

  /**
   * Compare semantic similarity between two texts
   */
  static async similarity(text1: string, text2: string): Promise<number> {
    const [emb1, emb2] = await Promise.all([
      this.embed(text1),
      this.embed(text2),
    ]);
    return this.cosineSimilarity(emb1, emb2);
  }

  private static cosineSimilarity(a: number[], b: number[]): number {
    let dotProduct = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < a.length; i++) {
      dotProduct += a[i] * b[i];
      normA += a[i] * a[i];
      normB += b[i] * b[i];
    }
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
  }
}
```

### 4. Rule-Based Readability Analyzer

```typescript
// packages/backend/src/analyzers/readability.ts

export interface ReadabilityResult {
  fleschKincaid: number;      // Grade level
  fleschReadingEase: number;  // 0-100 score
  gunningFog: number;         // Grade level
  avgSentenceLength: number;
  avgSyllablesPerWord: number;
  complexWordRatio: number;
  passiveVoiceCount: number;
  issues: ReadabilityIssue[];
}

export interface ReadabilityIssue {
  type: 'long_sentence' | 'complex_word' | 'passive_voice' | 'adverb_overuse';
  sentence: string;
  position: { start: number; end: number };
  suggestion: string;
}

export class ReadabilityAnalyzer {
  private static readonly LONG_SENTENCE_THRESHOLD = 25; // words
  private static readonly COMPLEX_SYLLABLE_THRESHOLD = 3;

  static analyze(text: string): ReadabilityResult {
    const sentences = this.splitSentences(text);
    const words = this.extractWords(text);
    const syllableCounts = words.map(w => this.countSyllables(w));
    
    const totalSentences = sentences.length;
    const totalWords = words.length;
    const totalSyllables = syllableCounts.reduce((a, b) => a + b, 0);
    const complexWords = syllableCounts.filter(s => s >= this.COMPLEX_SYLLABLE_THRESHOLD).length;

    const avgSentenceLength = totalWords / totalSentences;
    const avgSyllablesPerWord = totalSyllables / totalWords;

    // Flesch-Kincaid Grade Level
    const fleschKincaid = 0.39 * avgSentenceLength + 11.8 * avgSyllablesPerWord - 15.59;

    // Flesch Reading Ease
    const fleschReadingEase = 206.835 - 1.015 * avgSentenceLength - 84.6 * avgSyllablesPerWord;

    // Gunning Fog Index
    const gunningFog = 0.4 * (avgSentenceLength + 100 * (complexWords / totalWords));

    // Detect issues
    const issues = this.detectIssues(sentences, text);

    return {
      fleschKincaid: Math.round(fleschKincaid * 10) / 10,
      fleschReadingEase: Math.max(0, Math.min(100, Math.round(fleschReadingEase * 10) / 10)),
      gunningFog: Math.round(gunningFog * 10) / 10,
      avgSentenceLength: Math.round(avgSentenceLength * 10) / 10,
      avgSyllablesPerWord: Math.round(avgSyllablesPerWord * 100) / 100,
      complexWordRatio: Math.round((complexWords / totalWords) * 100) / 100,
      passiveVoiceCount: this.countPassiveVoice(sentences),
      issues,
    };
  }

  private static splitSentences(text: string): string[] {
    return text.match(/[^.!?]+[.!?]+/g) || [text];
  }

  private static extractWords(text: string): string[] {
    return text.toLowerCase().match(/[a-z']+/g) || [];
  }

  private static countSyllables(word: string): number {
    word = word.toLowerCase().replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
    word = word.replace(/^y/, '');
    const syllables = word.match(/[aeiouy]{1,2}/g);
    return syllables ? syllables.length : 1;
  }

  private static countPassiveVoice(sentences: string[]): number {
    const passivePattern = /\b(am|is|are|was|were|be|been|being)\s+\w+ed\b/gi;
    return sentences.filter(s => passivePattern.test(s)).length;
  }

  private static detectIssues(sentences: string[], fullText: string): ReadabilityIssue[] {
    const issues: ReadabilityIssue[] = [];
    let position = 0;

    for (const sentence of sentences) {
      const start = fullText.indexOf(sentence, position);
      const end = start + sentence.length;
      position = end;

      const wordCount = sentence.split(/\s+/).length;
      
      // Long sentence detection
      if (wordCount > this.LONG_SENTENCE_THRESHOLD) {
        issues.push({
          type: 'long_sentence',
          sentence,
          position: { start, end },
          suggestion: `This sentence has ${wordCount} words. Consider breaking it into shorter sentences for clarity.`,
        });
      }

      // Passive voice detection
      if (/\b(am|is|are|was|were|be|been|being)\s+\w+ed\b/i.test(sentence)) {
        issues.push({
          type: 'passive_voice',
          sentence,
          position: { start, end },
          suggestion: 'Consider using active voice for more direct, engaging writing.',
        });
      }
    }

    return issues;
  }
}
```

## Pipeline Manager

```typescript
// packages/backend/src/pipelines/index.ts
import { ClassifierPipeline } from './classifier';
import { GeneratorPipeline } from './generator';
import { EmbedderPipeline } from './embedder';
import { logger } from '../utils/logger';

export class PipelineManager {
  private static initialized = false;
  private static initPromise: Promise<void> | null = null;

  /**
   * Warm up all pipelines on startup
   */
  static async initialize(): Promise<void> {
    if (this.initialized) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = (async () => {
      logger.info('Initializing ML pipelines...');
      const start = Date.now();

      await Promise.all([
        ClassifierPipeline.getInstance(),
        GeneratorPipeline.getInstance(),
        EmbedderPipeline.getInstance(),
      ]);

      this.initialized = true;
      logger.info(`Pipelines initialized in ${Date.now() - start}ms`);
    })();

    return this.initPromise;
  }

  static isReady(): boolean {
    return this.initialized;
  }
}

export { ClassifierPipeline, GeneratorPipeline, EmbedderPipeline };
```

## Server Setup

```typescript
// packages/backend/src/server.ts
import Fastify from 'fastify';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import { analyzeRoutes } from './routes/analyze';
import { feedbackRoutes } from './routes/feedback';
import { healthRoutes } from './routes/health';
import { errorHandler } from './middleware/errorHandler';
import { PipelineManager } from './pipelines';

export async function createServer() {
  const app = Fastify({ logger: true });

  // CORS - only allow local connections
  await app.register(cors, {
    origin: ['http://localhost:*', 'tauri://localhost'],
  });

  // Rate limiting
  await app.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute',
  });

  // Routes
  await app.register(healthRoutes, { prefix: '/api' });
  await app.register(analyzeRoutes, { prefix: '/api' });
  await app.register(feedbackRoutes, { prefix: '/api' });

  // Error handling
  app.setErrorHandler(errorHandler);

  // Initialize pipelines before accepting requests
  await PipelineManager.initialize();

  return app;
}
```
