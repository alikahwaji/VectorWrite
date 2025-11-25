# Model Loading, Caching & Performance Strategy

## Model Selection

| Pipeline | Model | Size | Purpose |
|----------|-------|------|---------|
| text-classification | `Xenova/distilbert-base-uncased-finetuned-sst-2-english` | ~67MB | Sentiment/tone analysis |
| text2text-generation | `Xenova/t5-small` | ~242MB | Short feedback generation |
| feature-extraction | `Xenova/all-MiniLM-L6-v2` | ~23MB | Semantic embeddings |

**Total model size:** ~332MB (downloaded once, cached locally)

---

## Model Loading Strategy

### Lazy Loading with Singleton Pattern

```typescript
// packages/backend/src/pipelines/cache.ts
import { env } from '@xenova/transformers';
import path from 'path';
import fs from 'fs';

// Configure Transformers.js cache
const MODELS_DIR = path.join(process.cwd(), 'models');

export function configureModelCache(): void {
  // Ensure models directory exists
  if (!fs.existsSync(MODELS_DIR)) {
    fs.mkdirSync(MODELS_DIR, { recursive: true });
  }

  // Set cache directory
  env.cacheDir = MODELS_DIR;
  
  // Use local files if available (offline mode)
  env.localModelPath = MODELS_DIR;
  
  // Disable remote model fetching after initial download
  // env.allowRemoteModels = false; // Uncomment for strict offline
  
  // Use WASM backend (works everywhere)
  env.backends.onnx.wasm.numThreads = 4;
}
```

### Startup Preloading

```typescript
// packages/backend/src/index.ts
import { configureModelCache } from './pipelines/cache';
import { PipelineManager } from './pipelines';
import { createServer } from './server';
import { logger } from './utils/logger';

async function main() {
  // Configure cache before anything else
  configureModelCache();
  
  // Show loading indicator
  logger.info('VectorWrite starting...');
  logger.info('Loading AI models (first run may take a few minutes)...');
  
  // Preload all models
  const loadStart = Date.now();
  await PipelineManager.initialize();
  logger.info(`Models loaded in ${Date.now() - loadStart}ms`);
  
  // Start server
  const server = await createServer();
  await server.listen({ port: 3847, host: '127.0.0.1' });
  
  logger.info('VectorWrite ready at http://localhost:3847');
}

main().catch((err) => {
  logger.error('Failed to start:', err);
  process.exit(1);
});
```

### Model Download Script

```typescript
// scripts/download-models.ts
import { pipeline } from '@xenova/transformers';
import { configureModelCache } from '../packages/backend/src/pipelines/cache';

const MODELS = [
  { task: 'text-classification', model: 'Xenova/distilbert-base-uncased-finetuned-sst-2-english' },
  { task: 'text2text-generation', model: 'Xenova/t5-small' },
  { task: 'feature-extraction', model: 'Xenova/all-MiniLM-L6-v2' },
];

async function downloadModels() {
  configureModelCache();
  
  console.log('Downloading models for offline use...\n');
  
  for (const { task, model } of MODELS) {
    console.log(`Downloading ${model}...`);
    const start = Date.now();
    await pipeline(task as any, model);
    console.log(`  ✓ Downloaded in ${Date.now() - start}ms\n`);
  }
  
  console.log('All models downloaded successfully!');
  console.log('VectorWrite can now run fully offline.');
}

downloadModels().catch(console.error);
```

---

## Caching Strategy

### Model File Caching

```
models/
├── Xenova/
│   ├── distilbert-base-uncased-finetuned-sst-2-english/
│   │   ├── config.json
│   │   ├── tokenizer.json
│   │   ├── tokenizer_config.json
│   │   └── onnx/
│   │       └── model_quantized.onnx
│   ├── t5-small/
│   │   └── ...
│   └── all-MiniLM-L6-v2/
│       └── ...
└── .cache-version  # Track cache format version
```

### Result Caching (LRU)

```typescript
// packages/backend/src/services/cacheService.ts
import { LRUCache } from 'lru-cache';
import crypto from 'crypto';

interface CacheEntry<T> {
  result: T;
  timestamp: number;
}

export class ResultCache<T> {
  private cache: LRUCache<string, CacheEntry<T>>;
  private ttl: number;

  constructor(maxSize: number = 100, ttlMs: number = 300000) {
    this.cache = new LRUCache({ max: maxSize });
    this.ttl = ttlMs;
  }

  private hash(input: string): string {
    return crypto.createHash('sha256').update(input).digest('hex').slice(0, 16);
  }

  get(key: string): T | null {
    const entry = this.cache.get(this.hash(key));
    if (!entry) return null;
    
    // Check TTL
    if (Date.now() - entry.timestamp > this.ttl) {
      this.cache.delete(this.hash(key));
      return null;
    }
    
    return entry.result;
  }

  set(key: string, result: T): void {
    this.cache.set(this.hash(key), {
      result,
      timestamp: Date.now(),
    });
  }

  clear(): void {
    this.cache.clear();
  }
}

// Singleton caches for each pipeline
export const classificationCache = new ResultCache<any>(200, 600000); // 10 min
export const embeddingCache = new ResultCache<number[]>(500, 600000);
// Note: Generation results are NOT cached (each should be fresh)
```

---

## Error Handling

### Pipeline Error Wrapper

```typescript
// packages/backend/src/pipelines/errorHandler.ts
import { logger } from '../utils/logger';

export class PipelineError extends Error {
  constructor(
    public pipeline: string,
    public originalError: Error,
    public recoverable: boolean = true
  ) {
    super(`Pipeline '${pipeline}' error: ${originalError.message}`);
    this.name = 'PipelineError';
  }
}

export async function withPipelineErrorHandling<T>(
  pipelineName: string,
  operation: () => Promise<T>,
  fallback?: T
): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    logger.error(`Pipeline error in ${pipelineName}:`, error);
    
    if (fallback !== undefined) {
      logger.warn(`Using fallback for ${pipelineName}`);
      return fallback;
    }
    
    throw new PipelineError(
      pipelineName,
      error instanceof Error ? error : new Error(String(error))
    );
  }
}
```

### Graceful Degradation

```typescript
// packages/backend/src/services/analysisService.ts
import { withPipelineErrorHandling } from '../pipelines/errorHandler';
import { ClassifierPipeline } from '../pipelines/classifier';
import { ReadabilityAnalyzer } from '../analyzers/readability';

export class AnalysisService {
  async analyzeText(text: string, options: AnalysisOptions): Promise<AnalysisResult> {
    const results: Partial<AnalysisResult> = {};

    // Readability is rule-based, always works
    if (options.includeReadability) {
      results.readability = ReadabilityAnalyzer.analyze(text);
    }

    // Tone analysis with graceful fallback
    if (options.includeTone) {
      results.tone = await withPipelineErrorHandling(
        'classifier',
        () => ClassifierPipeline.classify(text),
        { primary: 'unknown', confidence: 0, breakdown: {} } // Fallback
      );
    }

    return results as AnalysisResult;
  }
}
```

---

## Performance Optimizations

### 1. WASM Threading

```typescript
// packages/backend/src/config/performance.ts
import { env } from '@xenova/transformers';
import os from 'os';

export function configurePerformance(): void {
  // Use available CPU cores (max 4 for WASM)
  const threads = Math.min(os.cpus().length, 4);
  env.backends.onnx.wasm.numThreads = threads;
  
  // Enable SIMD if available
  env.backends.onnx.wasm.simd = true;
}
```

### 2. Request Batching

```typescript
// packages/backend/src/services/batchProcessor.ts
export class BatchProcessor {
  private queue: Array<{ text: string; resolve: Function; reject: Function }> = [];
  private processing = false;
  private batchSize = 5;
  private batchDelayMs = 50;

  async add(text: string): Promise<any> {
    return new Promise((resolve, reject) => {
      this.queue.push({ text, resolve, reject });
      this.scheduleProcessing();
    });
  }

  private scheduleProcessing(): void {
    if (this.processing) return;
    
    setTimeout(() => this.processBatch(), this.batchDelayMs);
  }

  private async processBatch(): Promise<void> {
    if (this.queue.length === 0) {
      this.processing = false;
      return;
    }

    this.processing = true;
    const batch = this.queue.splice(0, this.batchSize);
    
    try {
      // Process batch together (more efficient for embeddings)
      const texts = batch.map(b => b.text);
      const results = await this.processTexts(texts);
      
      batch.forEach((item, i) => item.resolve(results[i]));
    } catch (error) {
      batch.forEach(item => item.reject(error));
    }

    // Process next batch
    this.processBatch();
  }

  private async processTexts(texts: string[]): Promise<any[]> {
    // Implementation depends on pipeline
    return texts.map(() => ({}));
  }
}
```

### 3. Streaming for Long Operations

```typescript
// packages/backend/src/routes/analyze.ts
import { FastifyInstance } from 'fastify';

export async function analyzeRoutes(app: FastifyInstance) {
  // SSE endpoint for progress updates
  app.get('/api/analyze/stream', async (request, reply) => {
    reply.raw.setHeader('Content-Type', 'text/event-stream');
    reply.raw.setHeader('Cache-Control', 'no-cache');
    reply.raw.setHeader('Connection', 'keep-alive');

    const sendEvent = (event: string, data: any) => {
      reply.raw.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    sendEvent('status', { stage: 'readability', progress: 0 });
    // ... processing with progress updates
    sendEvent('complete', { result: {} });
    
    reply.raw.end();
  });
}
```

### 4. Memory Management

```typescript
// packages/backend/src/utils/memory.ts
import { logger } from './logger';

export function monitorMemory(): void {
  setInterval(() => {
    const usage = process.memoryUsage();
    const heapUsedMB = Math.round(usage.heapUsed / 1024 / 1024);
    const heapTotalMB = Math.round(usage.heapTotal / 1024 / 1024);
    
    logger.debug(`Memory: ${heapUsedMB}MB / ${heapTotalMB}MB`);
    
    // Warn if memory usage is high
    if (heapUsedMB > 1024) {
      logger.warn('High memory usage detected');
    }
  }, 60000); // Check every minute
}

export function forceGC(): void {
  if (global.gc) {
    global.gc();
    logger.debug('Garbage collection triggered');
  }
}
```

---

## Offline Mode

```typescript
// packages/backend/src/config/offline.ts
import { env } from '@xenova/transformers';
import fs from 'fs';
import path from 'path';

export function checkOfflineReady(): { ready: boolean; missing: string[] } {
  const modelsDir = path.join(process.cwd(), 'models');
  const requiredModels = [
    'Xenova/distilbert-base-uncased-finetuned-sst-2-english',
    'Xenova/t5-small',
    'Xenova/all-MiniLM-L6-v2',
  ];

  const missing: string[] = [];
  
  for (const model of requiredModels) {
    const modelPath = path.join(modelsDir, model);
    if (!fs.existsSync(modelPath)) {
      missing.push(model);
    }
  }

  return { ready: missing.length === 0, missing };
}

export function enableStrictOffline(): void {
  env.allowRemoteModels = false;
}
```
