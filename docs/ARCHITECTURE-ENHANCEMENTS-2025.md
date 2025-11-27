# VectorWrite Architecture Enhancements 2025

**Document Version:** 1.0
**Date:** 2025-01-27
**Author:** Senior Architecture Review
**Status:** Design Phase

## Executive Summary

This document presents a comprehensive architectural enhancement plan for VectorWrite based on edge case testing findings. The design focuses on 15 pragmatic features organized into 4 implementation phases over 6-12 months.

**Key Metrics:**
- 15 new features proposed
- 4 implementation phases (Quick Wins → Advanced)
- ROI-optimized prioritization
- Maintains academic integrity principles
- Preserves offline-first, privacy-focused architecture

---

## Table of Contents

1. [Current Architecture Analysis](#1-current-architecture-analysis)
2. [Feature Catalog](#2-feature-catalog)
3. [Detailed Feature Designs](#3-detailed-feature-designs)
4. [Architecture Decision Records (ADRs)](#4-architecture-decision-records-adrs)
5. [Prioritization Matrix](#5-prioritization-matrix)
6. [Implementation Roadmap](#6-implementation-roadmap)
7. [Risk Assessment](#7-risk-assessment)
8. [Success Metrics](#8-success-metrics)

---

## 1. Current Architecture Analysis

### 1.1 Architecture Strengths

**What Works Well:**
- **Queue System**: Robust AsyncQueue with concurrency control prevents CPU overload
- **Caching Layer**: LRU cache with TTL reduces redundant computation (embeddings, readability)
- **Academic Integrity**: Multi-layer guardrails (token limits, prompt blocking, output validation)
- **Graceful Degradation**: Fallback values when ML operations timeout
- **Progressive Enhancement**: Already has basic chunking for long documents

**Architecture Pattern:** Layered + Pipeline Pattern
```
┌─────────────────────────────────────────┐
│         REST API (Fastify)              │
├─────────────────────────────────────────┤
│  Routes → Middleware → Services         │
├─────────────────────────────────────────┤
│  ML Pipelines (Classifier, Generator)   │
├─────────────────────────────────────────┤
│  Queue System (CPU Management)          │
├─────────────────────────────────────────┤
│  Transformers.js (ONNX Runtime)         │
└─────────────────────────────────────────┘
```

### 1.2 Identified Gaps (from QA Testing)

| Gap # | Issue | Impact | Current State |
|-------|-------|--------|---------------|
| 1 | No batch analysis | High | Individual requests only |
| 2 | No export/download | High | Results only in UI |
| 3 | No progressive results | Medium | All-or-nothing response |
| 4 | No request deduplication | Medium | Duplicate work on concurrent identical requests |
| 5 | No queue position feedback | Medium | Users see "processing" with no ETA |
| 6 | Limited language support | Low | English only, no RTL |
| 7 | No markdown/HTML awareness | Medium | Treats markup as text |
| 8 | No comparison beyond pairs | Low | Can only compare 2 sentences |
| 9 | No undo/history | High | Users can't track changes |
| 10 | Poor rate limit feedback | Medium | Generic 429 errors |

### 1.3 Constraints and Principles

**Must Preserve:**
- Offline-first operation (no cloud dependencies)
- Academic integrity guardrails (no essay generation)
- Privacy (all data local)
- Desktop application (not web service)
- CPU efficiency (queue-based processing)

**Technology Stack:**
- Backend: Node.js + Fastify + Transformers.js
- Models: DistilBERT, T5-Small, MiniLM (local ONNX)
- UI: Tauri + React (not in scope for this design)
- Storage: File system (no database)

---

## 2. Feature Catalog

### 2.1 Complete Feature List (15 Features)

#### Phase 1: Quick Wins (Low Effort, High Impact)

**F1: Enhanced Queue Feedback**
- User Story: "As a user, I want to see my position in the queue and estimated wait time"
- Complexity: LOW (2 days)
- Dependencies: None (uses existing queue system)

**F2: Request Deduplication**
- User Story: "As a user analyzing the same text multiple times, I want instant results from cache"
- Complexity: LOW (2 days)
- Dependencies: Existing cache system

**F3: Export to Markdown/JSON/HTML**
- User Story: "As a user, I want to download my analysis results for future reference"
- Complexity: LOW (3 days)
- Dependencies: Existing exportService.ts (already implemented!)

**F4: Improved Rate Limit Feedback**
- User Story: "As a user hitting rate limits, I want to know when I can retry"
- Complexity: LOW (1 day)
- Dependencies: None

#### Phase 2: Core Enhancements (Medium Effort, High Impact)

**F5: Batch Analysis API**
- User Story: "As a user with multiple documents, I want to analyze them all at once"
- Complexity: MEDIUM (5 days)
- Dependencies: Queue system, progress tracking

**F6: Progressive Results (Streaming)**
- User Story: "As a user analyzing long documents, I want to see results as they're ready"
- Complexity: MEDIUM (5 days)
- Dependencies: WebSocket or SSE implementation

**F7: Analysis History/Undo**
- User Story: "As a user, I want to see my past analyses and compare versions"
- Complexity: MEDIUM (5 days)
- Dependencies: Local storage, versioning system

**F8: Markdown/HTML Stripping**
- User Story: "As a user pasting from websites, I want accurate analysis without markup noise"
- Complexity: MEDIUM (3 days)
- Dependencies: DOMPurify or similar

**F9: Document Comparison (Multi-Version)**
- User Story: "As a user, I want to compare multiple drafts side-by-side"
- Complexity: MEDIUM (4 days)
- Dependencies: Embedder pipeline, diff algorithm

#### Phase 3: Advanced Features (High Effort, High Impact)

**F10: Plugin System for Custom Analyzers**
- User Story: "As a power user, I want to add custom analysis rules"
- Complexity: HIGH (10 days)
- Dependencies: Plugin architecture, sandboxing

**F11: Batch Export (PDF Reports)**
- User Story: "As a user, I want professional PDF reports of my analysis"
- Complexity: HIGH (7 days)
- Dependencies: PDF library (puppeteer or pdfkit)

**F12: Offline Language Detection & Multi-Language**
- User Story: "As a user writing in Spanish/French, I want basic readability analysis"
- Complexity: HIGH (10 days)
- Dependencies: Multi-language models (larger download)

#### Phase 4: Nice-to-Haves (Lower Priority)

**F13: RTL Language Support**
- User Story: "As a user writing in Arabic/Hebrew, I want proper text analysis"
- Complexity: HIGH (8 days)
- Dependencies: RTL-aware text processing

**F14: Advanced Caching (Persistent)**
- User Story: "As a user, I want my analysis cache to persist across restarts"
- Complexity: MEDIUM (3 days)
- Dependencies: File-based cache storage

**F15: Real-Time Collaborative Feedback**
- User Story: "As a student, I want to share my analysis with a tutor in real-time"
- Complexity: HIGH (15 days)
- Dependencies: WebRTC or socket-based sharing (conflicts with offline-first)

---

## 3. Detailed Feature Designs

### 3.1 F1: Enhanced Queue Feedback

**Problem:** Users see "processing" with no indication of wait time or position.

**Solution:** Expose queue position and estimated wait time in API responses.

#### Architecture

```typescript
// packages/backend/src/middleware/queueHeaders.ts (ALREADY EXISTS!)
// Extend to include position and ETA

interface QueueMetadata {
  queuePosition: number;
  estimatedWaitMs: number;
  queueSize: number;
  currentlyRunning: number;
}

// Return in response headers or body
{
  "success": true,
  "data": { ... },
  "queue": {
    "position": 3,
    "estimatedWaitMs": 2500,
    "message": "Your request is 3rd in line. Estimated wait: 3 seconds"
  }
}
```

#### Implementation Steps

1. Extend AsyncQueue to track task IDs and provide position lookup
2. Modify `withQueue()` helper to return queue metadata
3. Add middleware to inject queue info into responses
4. UI displays progress bar with ETA

#### API Changes

**Response Enhancement:**
```json
{
  "success": true,
  "data": { ... },
  "meta": {
    "processingTime": 450,
    "queueInfo": {
      "position": 0,
      "estimatedWaitMs": 0,
      "queuedAt": "2025-01-27T10:00:00Z"
    }
  }
}
```

**Complexity:** LOW
**Risk:** LOW (purely additive)
**Dependencies:** None

---

### 3.2 F2: Request Deduplication

**Problem:** Concurrent identical requests do duplicate work.

**Solution:** In-memory deduplication cache with result sharing.

#### Architecture

```typescript
// packages/backend/src/utils/requestDeduplication.ts

import { createHash } from 'crypto';

interface PendingRequest<T> {
  promise: Promise<T>;
  timestamp: number;
  subscribers: number;
}

class RequestDeduplicator<T> {
  private pending: Map<string, PendingRequest<T>> = new Map();
  private readonly ttlMs = 5000; // 5 second TTL

  /**
   * Execute a function, or return existing promise if already running
   */
  async deduplicate(
    key: string,
    fn: () => Promise<T>
  ): Promise<{ data: T; deduplicated: boolean }> {
    const hash = this.hash(key);

    // Check if request is already pending
    const existing = this.pending.get(hash);
    if (existing) {
      existing.subscribers++;
      logger.debug(`Request deduplicated (${existing.subscribers} subscribers)`);
      const data = await existing.promise;
      return { data, deduplicated: true };
    }

    // Start new request
    const promise = fn();
    this.pending.set(hash, {
      promise,
      timestamp: Date.now(),
      subscribers: 1,
    });

    // Cleanup after completion or timeout
    const cleanup = () => {
      setTimeout(() => this.pending.delete(hash), this.ttlMs);
    };
    promise.then(cleanup, cleanup);

    const data = await promise;
    return { data, deduplicated: false };
  }

  private hash(input: string): string {
    return createHash('sha256').update(input).digest('hex').slice(0, 16);
  }

  // Periodic cleanup of stale entries
  startCleanup(intervalMs = 10000): void {
    setInterval(() => {
      const now = Date.now();
      for (const [key, req] of this.pending.entries()) {
        if (now - req.timestamp > this.ttlMs) {
          this.pending.delete(key);
        }
      }
    }, intervalMs);
  }
}

export const analysisDeduplicator = new RequestDeduplicator();
export const rewriteDeduplicator = new RequestDeduplicator();
```

#### Integration

```typescript
// In packages/backend/src/routes/analyze.ts

app.post('/analyse', async (request, reply) => {
  const { text, options } = parsed.data;

  // Create deduplication key from request content
  const dedupKey = JSON.stringify({ text, options });

  const result = await analysisDeduplicator.deduplicate(
    dedupKey,
    async () => {
      // Existing analysis logic here
      return await performAnalysis(text, options);
    }
  );

  return {
    success: true,
    data: result.data,
    meta: {
      deduplicated: result.deduplicated,
      // ... other metadata
    }
  };
});
```

**Key Decisions:**
- TTL: 5 seconds (long enough to catch duplicate clicks, short enough to avoid stale results)
- Scope: Per-endpoint (separate deduplicators for analyse vs rewrite)
- Storage: In-memory only (no persistence needed)

**Complexity:** LOW
**Risk:** LOW
**Trade-offs:** Memory usage increases with concurrent requests (mitigated by TTL)

---

### 3.3 F3: Export to Multiple Formats

**Problem:** No way to save analysis results for later reference.

**Solution:** Export API with markdown, JSON, HTML, and PDF support.

#### Architecture

**Good News:** `packages/backend/src/services/exportService.ts` ALREADY EXISTS!

**Enhancement Needed:** Add API endpoint and UI integration.

```typescript
// packages/backend/src/routes/export.ts (NEW FILE)

import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { generateExport, getFileExtension, getMimeType } from '../services/exportService.js';

const ExportSchema = z.object({
  format: z.enum(['markdown', 'json', 'html']),
  data: z.object({
    title: z.string(),
    wordCount: z.number(),
    originalText: z.string().optional(),
    readability: z.any().optional(),
    structure: z.any().optional(),
    clarity: z.any().optional(),
    tone: z.any().optional(),
    highlights: z.array(z.any()).optional(),
  }),
  includeOriginal: z.boolean().default(false),
});

export async function exportRoutes(app: FastifyInstance) {
  /**
   * POST /export - Generate downloadable report
   */
  app.post('/export', async (request, reply) => {
    const parsed = ExportSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: parsed.error.errors[0].message,
        },
      });
    }

    const { format, data, includeOriginal } = parsed.data;

    try {
      const exportData = {
        ...data,
        timestamp: Date.now(),
        originalText: includeOriginal ? data.originalText : undefined,
      };

      const content = generateExport(exportData, format);
      const filename = `vectorwrite-analysis-${Date.now()}.${getFileExtension(format)}`;

      reply.header('Content-Type', getMimeType(format));
      reply.header('Content-Disposition', `attachment; filename="${filename}"`);

      return content;
    } catch (error) {
      logger.error('Export failed:', error);
      return reply.status(500).send({
        success: false,
        error: {
          code: 'EXPORT_ERROR',
          message: 'Failed to generate export',
        },
      });
    }
  });
}
```

#### UI Integration

```typescript
// packages/ui/src/hooks/useExport.ts (NEW FILE)

export function useExport() {
  const exportAnalysis = async (
    analysisData: AnalysisResult,
    format: 'markdown' | 'json' | 'html'
  ) => {
    const response = await fetch('/api/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ format, data: analysisData }),
    });

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `analysis-${Date.now()}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return { exportAnalysis };
}
```

**Complexity:** LOW (service already exists!)
**Risk:** LOW
**Implementation:** 3 days (endpoint + UI + testing)

---

### 3.4 F5: Batch Analysis API

**Problem:** Users can't analyze multiple documents efficiently.

**Solution:** Batch endpoint that processes multiple texts with progress tracking.

#### Architecture

```typescript
// packages/shared/src/types/api.ts (ADD)

export interface BatchAnalyzeRequest {
  items: Array<{
    id: string;           // Client-provided ID
    text: string;
    options?: Partial<AnalysisOptions>;
  }>;
  priority?: 'normal' | 'high';
}

export interface BatchAnalyzeResponse {
  success: boolean;
  data: {
    batchId: string;
    status: 'queued' | 'processing' | 'completed' | 'partial' | 'failed';
    total: number;
    completed: number;
    failed: number;
    results: Array<{
      id: string;
      status: 'pending' | 'processing' | 'completed' | 'failed';
      data?: AnalysisResult;
      error?: ApiError;
    }>;
  };
  meta: {
    startedAt: number;
    estimatedCompletionMs?: number;
  };
}
```

#### Implementation

```typescript
// packages/backend/src/services/batchProcessor.ts (NEW FILE)

import { v4 as uuidv4 } from 'uuid';
import { AsyncQueue } from '../utils/queue.js';
import { logger } from '../utils/logger.js';

interface BatchJob {
  batchId: string;
  items: BatchItem[];
  status: 'queued' | 'processing' | 'completed' | 'partial' | 'failed';
  startedAt: number;
  completedAt?: number;
}

interface BatchItem {
  id: string;
  text: string;
  options?: any;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  result?: any;
  error?: any;
}

class BatchProcessor {
  private jobs: Map<string, BatchJob> = new Map();
  private batchQueue = new AsyncQueue({ maxConcurrent: 1, taskTimeout: 300000 }); // 5 min

  /**
   * Submit a batch job for processing
   */
  async submitBatch(
    items: Array<{ id: string; text: string; options?: any }>
  ): Promise<string> {
    const batchId = uuidv4();

    const job: BatchJob = {
      batchId,
      items: items.map(item => ({
        ...item,
        status: 'pending',
      })),
      status: 'queued',
      startedAt: Date.now(),
    };

    this.jobs.set(batchId, job);

    // Queue the batch for processing
    this.batchQueue.enqueue(`batch-${batchId}`, async () => {
      await this.processBatch(batchId);
    });

    logger.info({ batchId, itemCount: items.length }, 'Batch job queued');

    return batchId;
  }

  /**
   * Get batch job status
   */
  getStatus(batchId: string): BatchJob | undefined {
    return this.jobs.get(batchId);
  }

  /**
   * Process all items in a batch sequentially
   */
  private async processBatch(batchId: string): Promise<void> {
    const job = this.jobs.get(batchId);
    if (!job) return;

    job.status = 'processing';
    let completedCount = 0;
    let failedCount = 0;

    for (const item of job.items) {
      item.status = 'processing';

      try {
        // Call existing analysis logic
        const result = await this.analyzeItem(item);
        item.result = result;
        item.status = 'completed';
        completedCount++;
      } catch (error) {
        item.error = {
          code: 'ANALYSIS_ERROR',
          message: error instanceof Error ? error.message : 'Unknown error',
        };
        item.status = 'failed';
        failedCount++;
      }

      // Update job progress
      logger.debug({ batchId, completed: completedCount, total: job.items.length }, 'Batch progress');
    }

    // Mark job as completed or partial
    job.status = failedCount === 0 ? 'completed' : failedCount < job.items.length ? 'partial' : 'failed';
    job.completedAt = Date.now();

    logger.info({ batchId, completedCount, failedCount }, 'Batch processing complete');
  }

  private async analyzeItem(item: BatchItem): Promise<any> {
    // Import and call existing analysis logic
    const { ReadabilityAnalyzer } = await import('../analyzers/readability.js');
    const { ClassifierPipeline } = await import('../pipelines/classifier.js');

    const readability = ReadabilityAnalyzer.analyze(item.text);
    const tone = await ClassifierPipeline.classify(item.text);

    return {
      readability,
      tone: {
        primary: tone.labels[0]?.label || 'unknown',
        confidence: tone.labels[0]?.score || 0,
      },
    };
  }

  /**
   * Clean up old jobs (keep for 1 hour)
   */
  startCleanup(): void {
    setInterval(() => {
      const maxAge = 60 * 60 * 1000; // 1 hour
      const now = Date.now();

      for (const [batchId, job] of this.jobs.entries()) {
        if (job.completedAt && now - job.completedAt > maxAge) {
          this.jobs.delete(batchId);
          logger.debug({ batchId }, 'Batch job cleaned up');
        }
      }
    }, 5 * 60 * 1000); // Check every 5 minutes
  }
}

export const batchProcessor = new BatchProcessor();
batchProcessor.startCleanup();
```

#### API Endpoint

```typescript
// packages/backend/src/routes/batch.ts (NEW FILE)

export async function batchRoutes(app: FastifyInstance) {
  /**
   * POST /batch/analyze - Submit batch analysis job
   */
  app.post('/batch/analyze', async (request, reply) => {
    const BatchSchema = z.object({
      items: z.array(
        z.object({
          id: z.string(),
          text: z.string().min(1).max(TOKEN_LIMITS.INPUT_MAX_CHARS),
          options: z.any().optional(),
        })
      ).min(1).max(20), // Max 20 items per batch
    });

    const parsed = BatchSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        success: false,
        error: {
          code: 'VALIDATION_ERROR',
          message: parsed.error.errors[0].message,
        },
      });
    }

    const batchId = await batchProcessor.submitBatch(parsed.data.items);

    return {
      success: true,
      data: {
        batchId,
        status: 'queued',
        total: parsed.data.items.length,
      },
    };
  });

  /**
   * GET /batch/:batchId - Get batch job status
   */
  app.get('/batch/:batchId', async (request, reply) => {
    const { batchId } = request.params as { batchId: string };

    const job = batchProcessor.getStatus(batchId);
    if (!job) {
      return reply.status(404).send({
        success: false,
        error: {
          code: 'NOT_FOUND',
          message: 'Batch job not found',
        },
      });
    }

    const completed = job.items.filter(i => i.status === 'completed').length;
    const failed = job.items.filter(i => i.status === 'failed').length;

    return {
      success: true,
      data: {
        batchId: job.batchId,
        status: job.status,
        total: job.items.length,
        completed,
        failed,
        results: job.items,
        meta: {
          startedAt: job.startedAt,
          completedAt: job.completedAt,
          duration: job.completedAt ? job.completedAt - job.startedAt : undefined,
        },
      },
    };
  });
}
```

**Complexity:** MEDIUM (5 days)
**Risk:** MEDIUM (CPU load management critical)
**Trade-offs:**
- Sequential processing prevents CPU overload but increases total time
- In-memory storage limits batch history (mitigated by 1-hour cleanup)
- No persistence across server restarts (acceptable for desktop app)

---

### 3.5 F6: Progressive Results (Streaming)

**Problem:** Long documents show no feedback until complete.

**Solution:** Server-Sent Events (SSE) to stream partial results.

#### Architecture Choice: SSE vs WebSocket

| Factor | SSE | WebSocket |
|--------|-----|-----------|
| Complexity | LOW | MEDIUM |
| Browser Support | Excellent | Excellent |
| Bi-directional | No (one-way) | Yes |
| Reconnection | Automatic | Manual |
| Use Case Fit | Perfect (server → client) | Overkill |

**Decision:** Use SSE (simpler, sufficient for one-way streaming)

#### Implementation

```typescript
// packages/backend/src/routes/streamAnalyze.ts (NEW FILE)

import { FastifyInstance } from 'fastify';
import { DocumentChunker } from '../utils/chunking.js';
import { ReadabilityAnalyzer } from '../analyzers/readability.js';
import { ClassifierPipeline } from '../pipelines/classifier.js';

export async function streamAnalyzeRoutes(app: FastifyInstance) {
  /**
   * POST /analyse/stream - Stream analysis results as chunks are processed
   */
  app.post('/analyse/stream', async (request, reply) => {
    const parsed = AnalyzeSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: 'Invalid request' });
    }

    const { text, options } = parsed.data;
    const chunks = DocumentChunker.chunk(text);

    // Set up SSE
    reply.raw.setHeader('Content-Type', 'text/event-stream');
    reply.raw.setHeader('Cache-Control', 'no-cache');
    reply.raw.setHeader('Connection', 'keep-alive');

    // Send initial status
    sendEvent(reply, 'started', {
      totalChunks: chunks.length,
      estimatedTimeMs: chunks.length * 2000, // 2s per chunk estimate
    });

    let processedChunks = 0;

    try {
      for (const chunk of chunks) {
        // Process chunk
        const chunkResult = await analyzeChunk(chunk);
        processedChunks++;

        // Stream partial result
        sendEvent(reply, 'progress', {
          chunkIndex: chunk.index,
          processed: processedChunks,
          total: chunks.length,
          result: chunkResult,
        });
      }

      // Send final aggregated result
      const finalResult = aggregateResults(chunks);
      sendEvent(reply, 'completed', finalResult);

    } catch (error) {
      sendEvent(reply, 'error', {
        message: error instanceof Error ? error.message : 'Analysis failed',
      });
    } finally {
      reply.raw.end();
    }
  });
}

function sendEvent(reply: any, event: string, data: any): void {
  reply.raw.write(`event: ${event}\n`);
  reply.raw.write(`data: ${JSON.stringify(data)}\n\n`);
}

async function analyzeChunk(chunk: any): Promise<any> {
  const readability = ReadabilityAnalyzer.analyze(chunk.text);
  const tone = await ClassifierPipeline.classify(chunk.text);

  return {
    readability,
    tone: {
      primary: tone.labels[0]?.label,
      confidence: tone.labels[0]?.score,
    },
  };
}
```

#### Client-Side Integration

```typescript
// packages/ui/src/hooks/useStreamingAnalysis.ts (NEW FILE)

import { useState, useCallback } from 'react';

interface StreamProgress {
  processed: number;
  total: number;
  percentage: number;
  partialResults: any[];
}

export function useStreamingAnalysis() {
  const [progress, setProgress] = useState<StreamProgress | null>(null);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<Error | null>(null);

  const analyze = useCallback(async (text: string, options: any) => {
    const eventSource = new EventSource('/api/analyse/stream', {
      method: 'POST',
      body: JSON.stringify({ text, options }),
    });

    eventSource.addEventListener('started', (e) => {
      const data = JSON.parse(e.data);
      setProgress({
        processed: 0,
        total: data.totalChunks,
        percentage: 0,
        partialResults: [],
      });
    });

    eventSource.addEventListener('progress', (e) => {
      const data = JSON.parse(e.data);
      setProgress(prev => ({
        processed: data.processed,
        total: data.total,
        percentage: (data.processed / data.total) * 100,
        partialResults: [...(prev?.partialResults || []), data.result],
      }));
    });

    eventSource.addEventListener('completed', (e) => {
      const data = JSON.parse(e.data);
      setResult(data);
      eventSource.close();
    });

    eventSource.addEventListener('error', (e) => {
      const data = JSON.parse(e.data);
      setError(new Error(data.message));
      eventSource.close();
    });
  }, []);

  return { analyze, progress, result, error };
}
```

**Complexity:** MEDIUM (5 days)
**Risk:** MEDIUM (SSE support in Fastify, connection management)
**Trade-offs:**
- Increases server complexity (connection management)
- Better UX for long documents
- Fallback to standard API if SSE unavailable

---

### 3.6 F7: Analysis History & Undo

**Problem:** Users can't track changes or revert to previous versions.

**Solution:** Local storage-based history with version tracking.

#### Architecture

```typescript
// packages/backend/src/services/historyService.ts (NEW FILE)

import fs from 'fs/promises';
import path from 'path';
import { logger } from '../utils/logger.js';

interface HistoryEntry {
  id: string;
  timestamp: number;
  text: string;
  textHash: string;
  analysisResult: any;
  metadata: {
    wordCount: number;
    version: number;
  };
}

class HistoryService {
  private historyDir: string;
  private maxEntries = 100; // Keep last 100 analyses

  constructor(baseDir: string = './data') {
    this.historyDir = path.join(baseDir, 'history');
    this.ensureHistoryDir();
  }

  private async ensureHistoryDir(): Promise<void> {
    try {
      await fs.mkdir(this.historyDir, { recursive: true });
    } catch (error) {
      logger.error('Failed to create history directory:', error);
    }
  }

  /**
   * Save analysis to history
   */
  async save(entry: Omit<HistoryEntry, 'id' | 'timestamp'>): Promise<string> {
    const id = `analysis_${Date.now()}_${this.generateId()}`;
    const historyEntry: HistoryEntry = {
      id,
      timestamp: Date.now(),
      ...entry,
    };

    const filename = `${id}.json`;
    const filepath = path.join(this.historyDir, filename);

    try {
      await fs.writeFile(filepath, JSON.stringify(historyEntry, null, 2));
      logger.info({ id }, 'Analysis saved to history');

      // Cleanup old entries
      await this.cleanupOldEntries();

      return id;
    } catch (error) {
      logger.error('Failed to save history entry:', error);
      throw error;
    }
  }

  /**
   * Get history entry by ID
   */
  async get(id: string): Promise<HistoryEntry | null> {
    const filepath = path.join(this.historyDir, `${id}.json`);

    try {
      const content = await fs.readFile(filepath, 'utf-8');
      return JSON.parse(content);
    } catch (error) {
      logger.debug({ id }, 'History entry not found');
      return null;
    }
  }

  /**
   * List recent history entries
   */
  async list(limit: number = 20): Promise<HistoryEntry[]> {
    try {
      const files = await fs.readdir(this.historyDir);
      const jsonFiles = files.filter(f => f.endsWith('.json'));

      // Sort by timestamp (newest first)
      jsonFiles.sort((a, b) => {
        const timeA = parseInt(a.split('_')[1]);
        const timeB = parseInt(b.split('_')[1]);
        return timeB - timeA;
      });

      const entries: HistoryEntry[] = [];
      for (const file of jsonFiles.slice(0, limit)) {
        const content = await fs.readFile(path.join(this.historyDir, file), 'utf-8');
        entries.push(JSON.parse(content));
      }

      return entries;
    } catch (error) {
      logger.error('Failed to list history:', error);
      return [];
    }
  }

  /**
   * Delete history entry
   */
  async delete(id: string): Promise<boolean> {
    const filepath = path.join(this.historyDir, `${id}.json`);

    try {
      await fs.unlink(filepath);
      logger.info({ id }, 'History entry deleted');
      return true;
    } catch (error) {
      logger.error({ id }, 'Failed to delete history entry');
      return false;
    }
  }

  /**
   * Compare two versions
   */
  async compare(id1: string, id2: string): Promise<any> {
    const [entry1, entry2] = await Promise.all([
      this.get(id1),
      this.get(id2),
    ]);

    if (!entry1 || !entry2) {
      throw new Error('One or both entries not found');
    }

    // Simple diff calculation
    return {
      original: entry1,
      revised: entry2,
      changes: {
        wordCountDelta: entry2.metadata.wordCount - entry1.metadata.wordCount,
        clarityImprovement: entry2.analysisResult.clarity?.score - entry1.analysisResult.clarity?.score,
        readabilityImprovement: entry2.analysisResult.readability?.fleschReadingEase - entry1.analysisResult.readability?.fleschReadingEase,
      },
    };
  }

  private async cleanupOldEntries(): Promise<void> {
    try {
      const files = await fs.readdir(this.historyDir);
      const jsonFiles = files.filter(f => f.endsWith('.json'));

      if (jsonFiles.length <= this.maxEntries) return;

      // Sort by timestamp
      jsonFiles.sort((a, b) => {
        const timeA = parseInt(a.split('_')[1]);
        const timeB = parseInt(b.split('_')[1]);
        return timeA - timeB; // Oldest first
      });

      // Delete oldest entries
      const toDelete = jsonFiles.slice(0, jsonFiles.length - this.maxEntries);
      await Promise.all(
        toDelete.map(file => fs.unlink(path.join(this.historyDir, file)))
      );

      logger.info({ deleted: toDelete.length }, 'Cleaned up old history entries');
    } catch (error) {
      logger.error('History cleanup failed:', error);
    }
  }

  private generateId(): string {
    return Math.random().toString(36).slice(2, 11);
  }
}

export const historyService = new HistoryService();
```

#### API Endpoints

```typescript
// packages/backend/src/routes/history.ts (NEW FILE)

export async function historyRoutes(app: FastifyInstance) {
  /**
   * GET /history - List recent analyses
   */
  app.get('/history', async (request, reply) => {
    const { limit } = request.query as { limit?: number };
    const entries = await historyService.list(limit || 20);

    return {
      success: true,
      data: {
        entries: entries.map(e => ({
          id: e.id,
          timestamp: e.timestamp,
          wordCount: e.metadata.wordCount,
          version: e.metadata.version,
          preview: e.text.slice(0, 100),
        })),
      },
    };
  });

  /**
   * GET /history/:id - Get specific history entry
   */
  app.get('/history/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const entry = await historyService.get(id);

    if (!entry) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'History entry not found' },
      });
    }

    return { success: true, data: entry };
  });

  /**
   * DELETE /history/:id - Delete history entry
   */
  app.delete('/history/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const deleted = await historyService.delete(id);

    if (!deleted) {
      return reply.status(404).send({
        success: false,
        error: { code: 'NOT_FOUND', message: 'History entry not found' },
      });
    }

    return { success: true, data: { deleted: true } };
  });

  /**
   * POST /history/compare - Compare two versions
   */
  app.post('/history/compare', async (request, reply) => {
    const { id1, id2 } = request.body as { id1: string; id2: string };

    try {
      const comparison = await historyService.compare(id1, id2);
      return { success: true, data: comparison };
    } catch (error) {
      return reply.status(400).send({
        success: false,
        error: {
          code: 'COMPARISON_ERROR',
          message: error instanceof Error ? error.message : 'Comparison failed',
        },
      });
    }
  });
}
```

**Complexity:** MEDIUM (5 days)
**Risk:** LOW (file I/O is straightforward)
**Storage:** File-based (100 entries ≈ 5-10 MB)

---

### 3.7 F8: Markdown/HTML Stripping

**Problem:** Analysis treats markup as text, skewing metrics.

**Solution:** Pre-process input to strip formatting while preserving content.

#### Implementation

```typescript
// packages/backend/src/utils/contentExtractor.ts (NEW FILE)

import { JSDOM } from 'jsdom';
import createDOMPurify from 'dompurify';

const window = new JSDOM('').window;
const DOMPurify = createDOMPurify(window as any);

export class ContentExtractor {
  /**
   * Extract plain text from HTML
   */
  static fromHTML(html: string): string {
    // Sanitize HTML first
    const clean = DOMPurify.sanitize(html, {
      ALLOWED_TAGS: ['p', 'br', 'h1', 'h2', 'h3', 'li', 'blockquote'],
      ALLOWED_ATTR: [],
    });

    // Parse and extract text
    const dom = new JSDOM(clean);
    const text = dom.window.document.body.textContent || '';

    // Normalize whitespace
    return text.replace(/\s+/g, ' ').trim();
  }

  /**
   * Extract plain text from Markdown
   */
  static fromMarkdown(markdown: string): string {
    let text = markdown;

    // Remove headers
    text = text.replace(/^#{1,6}\s+/gm, '');

    // Remove bold/italic
    text = text.replace(/(\*\*|__)(.*?)\1/g, '$2');
    text = text.replace(/(\*|_)(.*?)\1/g, '$2');

    // Remove links but keep text
    text = text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

    // Remove images
    text = text.replace(/!\[([^\]]*)\]\([^)]+\)/g, '');

    // Remove code blocks
    text = text.replace(/```[\s\S]*?```/g, '');
    text = text.replace(/`([^`]+)`/g, '$1');

    // Remove horizontal rules
    text = text.replace(/^[-*_]{3,}$/gm, '');

    // Normalize whitespace
    return text.replace(/\s+/g, ' ').trim();
  }

  /**
   * Auto-detect content type and extract
   */
  static extract(input: string): { text: string; format: 'plain' | 'html' | 'markdown' } {
    // Detect HTML
    if (/<[^>]+>/.test(input)) {
      return {
        text: this.fromHTML(input),
        format: 'html',
      };
    }

    // Detect Markdown
    if (/^#{1,6}\s+|[\*_]{1,2}[^*_]+[\*_]{1,2}|\[[^\]]+\]\([^)]+\)/.test(input)) {
      return {
        text: this.fromMarkdown(input),
        format: 'markdown',
      };
    }

    // Plain text
    return {
      text: input.trim(),
      format: 'plain',
    };
  }
}
```

#### Integration into Analysis

```typescript
// In packages/backend/src/routes/analyze.ts

app.post('/analyse', async (request, reply) => {
  const { text, options } = parsed.data;

  // Auto-extract plain text from formatted input
  const extracted = ContentExtractor.extract(text);
  const cleanText = extracted.text;

  // Use cleanText for analysis
  const result = await performAnalysis(cleanText, options);

  return {
    success: true,
    data: result,
    meta: {
      inputFormat: extracted.format,
      originalLength: text.length,
      extractedLength: cleanText.length,
    },
  };
});
```

**Complexity:** MEDIUM (3 days)
**Risk:** LOW
**Dependencies:** `jsdom`, `dompurify` (already used in codebase)

---

## 4. Architecture Decision Records (ADRs)

### ADR-001: Request Deduplication Strategy

**Status:** Proposed
**Date:** 2025-01-27
**Context:**

Users clicking "Analyze" multiple times on the same text creates duplicate work, wasting CPU and increasing latency.

**Decision:**

Implement in-memory request deduplication with 5-second TTL using SHA-256 content hashing.

**Alternatives Considered:**

1. **No deduplication** - Simple but wasteful
2. **Persistent cache** - Overkill, adds storage complexity
3. **Client-side debouncing** - Doesn't help with multiple tabs/windows

**Consequences:**

**Positive:**
- Eliminates duplicate work on identical concurrent requests
- Reduces CPU load during high-traffic periods
- Improves response time for duplicate requests (instant cache hit)

**Negative:**
- Increased memory usage (mitigated by TTL and cleanup)
- Adds complexity to request handling
- No benefit for unique requests

**Trade-offs:**
- TTL of 5 seconds balances freshness vs deduplication window
- In-memory only (no persistence) keeps system simple

---

### ADR-002: Progressive Results via SSE vs WebSocket

**Status:** Proposed
**Date:** 2025-01-27
**Context:**

Long document analysis (5000+ words) can take 10-30 seconds. Users see no feedback until completion.

**Decision:**

Use Server-Sent Events (SSE) for streaming partial results, not WebSockets.

**Rationale:**

| Requirement | SSE | WebSocket |
|-------------|-----|-----------|
| One-way communication (server → client) | ✓ Perfect fit | Overkill |
| Auto-reconnection | ✓ Built-in | Manual implementation |
| Browser support | ✓ Universal | ✓ Universal |
| Implementation complexity | LOW | MEDIUM |
| HTTP/2 compatibility | ✓ Excellent | ✓ Good |

**Alternatives Considered:**

1. **WebSockets** - More complex, bi-directional capability not needed
2. **Long polling** - Inefficient, high latency
3. **Regular polling** - Wasteful, poor UX

**Consequences:**

**Positive:**
- Simple implementation (fits REST architecture)
- Automatic reconnection on network issues
- Native EventSource API in browsers
- Can fall back to standard endpoint if SSE unavailable

**Negative:**
- One-way only (but we don't need client → server streaming)
- Connection management overhead
- Not suitable for binary data (not needed here)

---

### ADR-003: History Storage - File System vs Database

**Status:** Proposed
**Date:** 2025-01-27
**Context:**

Need to store analysis history for undo/comparison features. Desktop app, no server infrastructure.

**Decision:**

Use file-system based storage (JSON files) instead of embedded database.

**Rationale:**

| Factor | File System | SQLite | LevelDB |
|--------|-------------|--------|---------|
| Complexity | LOW | MEDIUM | MEDIUM |
| Portability | ✓ Excellent | Good | Good |
| Query capability | Limited | ✓ Excellent | Limited |
| Backup/sync | ✓ Simple | Requires export | Complex |
| Desktop fit | ✓ Perfect | Good | Good |

**Alternatives Considered:**

1. **SQLite** - Overkill for simple history storage, adds dependency
2. **LevelDB** - Good but unnecessary complexity
3. **LocalStorage (UI)** - Size limits, not accessible from backend

**Consequences:**

**Positive:**
- No additional dependencies
- Easy backup (just copy `history/` folder)
- Human-readable (JSON files)
- Simple cleanup (delete old files)
- Works seamlessly with Tauri file system access

**Negative:**
- No complex queries (acceptable - we only need list/get/delete)
- Slower for large-scale searches (not a use case)
- No transactions (not needed for single-user desktop app)

**Mitigations:**
- Limit to 100 entries (auto-cleanup)
- Use timestamps in filenames for efficient sorting
- Index files by date for quick recent lookup

---

### ADR-004: Batch Processing - Sequential vs Parallel

**Status:** Proposed
**Date:** 2025-01-27
**Context:**

Batch analysis of 10-20 documents could be processed in parallel or sequentially.

**Decision:**

Process batch items **sequentially** within existing queue system.

**Rationale:**

The existing AsyncQueue system prevents CPU overload by limiting concurrent ML operations:
- ML queue: 1 concurrent task
- Analysis queue: 2 concurrent tasks

Parallel batch processing would bypass these limits and thrash CPU.

**Alternatives Considered:**

1. **Fully parallel** - Fast but would overload CPU, defeating queue purpose
2. **Semi-parallel (max 2 concurrent per batch)** - Complex, marginal benefit
3. **Sequential** - Slower but respects CPU limits, predictable

**Consequences:**

**Positive:**
- Respects existing CPU management strategy
- Predictable resource usage
- No risk of CPU thrashing
- Simpler implementation

**Negative:**
- Batch of 20 documents takes 20x single document time
- No speed improvement over individual requests

**Mitigations:**
- Set batch limit to 20 items max
- Provide clear ETA in progress updates
- Allow batch cancellation
- Recommend smaller batches for faster results

**Future Enhancement:**
- Adaptive concurrency based on CPU usage monitoring
- Priority queue for interactive vs batch requests

---

## 5. Prioritization Matrix

### 5.1 Scoring Methodology

Each feature scored on:
- **User Impact:** 1-10 (how many users benefit, severity of pain point)
- **Dev Effort:** Person-days (realistic estimates)
- **Technical Risk:** 1-10 (1=low, 10=high)
- **ROI Score:** Impact / (Effort × Risk) × 100

### 5.2 Complete Feature Rankings

| Rank | Feature | Impact | Effort (days) | Risk | ROI | Phase |
|------|---------|--------|---------------|------|-----|-------|
| 1 | F4: Improved Rate Limit Feedback | 7 | 1 | 1 | 700 | 1 |
| 2 | F1: Enhanced Queue Feedback | 8 | 2 | 2 | 200 | 1 |
| 3 | F3: Export (Markdown/JSON/HTML) | 9 | 3 | 1 | 300 | 1 |
| 4 | F2: Request Deduplication | 7 | 2 | 2 | 175 | 1 |
| 5 | F8: Markdown/HTML Stripping | 8 | 3 | 2 | 133 | 2 |
| 6 | F7: Analysis History/Undo | 9 | 5 | 2 | 90 | 2 |
| 7 | F5: Batch Analysis API | 8 | 5 | 4 | 40 | 2 |
| 8 | F6: Progressive Results (SSE) | 7 | 5 | 5 | 28 | 2 |
| 9 | F9: Multi-Version Comparison | 6 | 4 | 3 | 50 | 2 |
| 10 | F14: Persistent Caching | 5 | 3 | 2 | 83 | 3 |
| 11 | F11: PDF Export | 7 | 7 | 4 | 25 | 3 |
| 12 | F10: Plugin System | 6 | 10 | 6 | 10 | 3 |
| 13 | F12: Multi-Language Support | 5 | 10 | 7 | 7 | 4 |
| 14 | F13: RTL Language Support | 3 | 8 | 6 | 6 | 4 |
| 15 | F15: Real-Time Collaboration | 4 | 15 | 9 | 3 | 4 |

### 5.3 Prioritization Insights

**Phase 1 (Quick Wins):** Total 8 days, ROI 344
- All features deliver immediate value with minimal risk
- No dependencies, can be implemented in parallel
- Quick user satisfaction improvements

**Phase 2 (Core Enhancements):** Total 21 days, ROI 89
- Major capability additions (batch, streaming, history)
- Higher complexity but high user demand
- Some interdependencies (history enables comparison)

**Phase 3 (Advanced Features):** Total 20 days, ROI 39
- Nice-to-have features with longer development time
- PDF export highly requested but complex
- Plugin system enables community contributions

**Phase 4 (Low Priority):** Total 33 days, ROI 5
- Limited user base (non-English writers)
- High complexity, low ROI
- Conflicts with core principles (F15: real-time = cloud dependency)

---

## 6. Implementation Roadmap

### Phase 1: Quick Wins (2-3 weeks)

**Objective:** Deliver immediate value with minimal risk.

**Timeline:** Weeks 1-3
**Total Effort:** 8 person-days
**Expected ROI:** 344 (highest)

#### Sprint 1 (Week 1)
- **F4: Improved Rate Limit Feedback** (1 day)
  - Add `Retry-After` header
  - Return clear error messages with retry time
  - UI displays countdown timer

- **F1: Enhanced Queue Feedback** (2 days)
  - Extend queue metadata
  - Add position/ETA to responses
  - UI progress indicators

#### Sprint 2 (Week 2)
- **F3: Export API** (3 days)
  - Wire up existing exportService to API endpoint
  - Add download triggers in UI
  - Support Markdown, JSON, HTML

#### Sprint 3 (Week 3)
- **F2: Request Deduplication** (2 days)
  - Implement RequestDeduplicator class
  - Integrate into analyze/rewrite routes
  - Add deduplication metrics to health endpoint

**Deliverables:**
- 4 new features shipped
- Improved UX for all users
- Foundation for Phase 2 (queue system enhancements)

---

### Phase 2: Core Enhancements (6-8 weeks)

**Objective:** Major capability additions based on user feedback.

**Timeline:** Weeks 4-11
**Total Effort:** 21 person-days

#### Sprint 4-5 (Weeks 4-5)
- **F7: Analysis History/Undo** (5 days)
  - Implement HistoryService (file-based storage)
  - Add history API endpoints
  - UI for browsing/comparing past analyses
  - Undo functionality

#### Sprint 6 (Week 6)
- **F8: Markdown/HTML Stripping** (3 days)
  - Implement ContentExtractor
  - Auto-detect and clean formatted input
  - Test with real-world web content

#### Sprint 7-8 (Weeks 7-8)
- **F5: Batch Analysis API** (5 days)
  - Implement BatchProcessor
  - Add batch endpoints
  - Progress tracking
  - Batch export integration

#### Sprint 9-10 (Weeks 9-10)
- **F6: Progressive Results (SSE)** (5 days)
  - Implement SSE streaming
  - Chunk-by-chunk result delivery
  - Client-side EventSource integration
  - Fallback to standard API

#### Sprint 11 (Week 11)
- **F9: Multi-Version Comparison** (4 days)
  - Extend history service
  - Side-by-side comparison UI
  - Diff visualization

**Deliverables:**
- Batch processing capability
- History and versioning system
- Streaming analysis for long documents
- Smart content extraction

---

### Phase 3: Advanced Features (6-8 weeks)

**Objective:** Premium features and extensibility.

**Timeline:** Weeks 12-19
**Total Effort:** 20 person-days

#### Sprint 12-13 (Weeks 12-13)
- **F11: PDF Export** (7 days)
  - Research PDF libraries (puppeteer vs pdfkit)
  - Implement PDF report generation
  - Custom templates
  - Branding options

#### Sprint 14 (Week 14)
- **F14: Persistent Caching** (3 days)
  - File-based cache storage
  - Cache warming on startup
  - LRU eviction with persistence

#### Sprint 15-16 (Weeks 15-16)
- **F10: Plugin System** (10 days)
  - Define plugin API
  - Sandbox execution environment
  - Plugin discovery/loading
  - Example plugins (custom readability rules)
  - Documentation

**Deliverables:**
- Professional PDF reports
- Plugin architecture for extensibility
- Persistent performance improvements

---

### Phase 4: Future Considerations (Deferred)

**Features:**
- F12: Multi-Language Support (10 days, ROI 7)
- F13: RTL Language Support (8 days, ROI 6)
- F15: Real-Time Collaboration (15 days, ROI 3)

**Recommendation:** Defer indefinitely unless user demand increases significantly.

**Alternative Approach:**
- For F12/F13: Partner with specialized tools instead of building in-house
- For F15: Conflicts with offline-first principle; explore async sharing instead

---

## 7. Risk Assessment

### 7.1 Technical Risks

#### High-Risk Items

**R1: Progressive Results (F6) - SSE Connection Management**
- **Risk:** SSE connections may be unstable in desktop app context
- **Likelihood:** MEDIUM
- **Impact:** HIGH (broken feature)
- **Mitigation:**
  - Implement automatic fallback to standard API
  - Thorough testing on Windows/Mac/Linux
  - Add connection health checks
  - Timeout and retry logic

**R2: Batch Processing (F5) - CPU Overload**
- **Risk:** Large batches could still overload CPU despite queuing
- **Likelihood:** MEDIUM
- **Impact:** HIGH (app freezes)
- **Mitigation:**
  - Hard limit: 20 items per batch
  - Sequential processing within queue
  - CPU usage monitoring
  - Cancellation capability

**R3: Plugin System (F10) - Security**
- **Risk:** User-provided plugins could execute malicious code
- **Likelihood:** LOW (desktop app, user's own code)
- **Impact:** HIGH (system compromise)
- **Mitigation:**
  - Sandboxed execution (VM2 or similar)
  - Strict API surface
  - No file system access outside plugin directory
  - Code review recommendations in docs

#### Medium-Risk Items

**R4: History Storage (F7) - Disk Space**
- **Risk:** 100 history entries could consume significant disk space
- **Likelihood:** LOW
- **Impact:** MEDIUM (wasted disk space)
- **Mitigation:**
  - Calculate average entry size: ~50KB (5MB total)
  - User-configurable retention (default 100)
  - Compression for old entries
  - Disk space warning in UI

**R5: Export (F3/F11) - File Path Security**
- **Risk:** Path traversal vulnerabilities in export downloads
- **Likelihood:** LOW
- **Impact:** MEDIUM (file system access)
- **Mitigation:**
  - Sanitize filenames
  - Use Tauri's safe file dialog
  - No user-provided paths in API

### 7.2 Dependency Risks

| Dependency | Risk | Mitigation |
|------------|------|------------|
| `jsdom` (F8) | Heavy package | Already in use, no new risk |
| `puppeteer` (F11) | 300MB+ chromium bundle | Use `pdfkit` instead (lighter) |
| SSE in Fastify (F6) | Not native | Use `fastify-sse` plugin |
| File system (F7) | Cross-platform issues | Use Node.js `fs/promises` (standard) |

### 7.3 User Experience Risks

**R6: Learning Curve - New Features**
- **Risk:** Users overwhelmed by new functionality
- **Impact:** MEDIUM (feature abandonment)
- **Mitigation:**
  - Gradual rollout (one phase at a time)
  - In-app tutorials
  - Sensible defaults
  - Optional advanced features

**R7: Performance Degradation**
- **Risk:** New features slow down core functionality
- **Impact:** HIGH (poor UX)
- **Mitigation:**
  - Performance benchmarks before/after
  - Lazy loading for history/export features
  - Keep hot path (analysis) optimized
  - Regular profiling

---

## 8. Success Metrics

### 8.1 Feature-Specific KPIs

#### Phase 1 Metrics

**F1: Enhanced Queue Feedback**
- **Metric:** % users seeing "position in queue" message
- **Target:** 100% of queued requests
- **Measurement:** Server logs

**F2: Request Deduplication**
- **Metric:** Cache hit rate on duplicate requests
- **Target:** >30% for identical text analysis
- **Measurement:** `/health/detailed` endpoint

**F3: Export API**
- **Metric:** Export usage rate
- **Target:** >20% of analyses exported
- **Measurement:** Export endpoint calls / total analyses

**F4: Rate Limit Feedback**
- **Metric:** User retry success rate after rate limit
- **Target:** >80% retry within suggested window
- **Measurement:** 429 errors followed by successful requests

#### Phase 2 Metrics

**F5: Batch Analysis**
- **Metric:** Average batch size
- **Target:** 5-10 items per batch
- **Measurement:** Batch endpoint analytics

**F6: Progressive Results**
- **Metric:** Abandonment rate for long documents
- **Target:** <5% (vs 20% without streaming)
- **Measurement:** SSE disconnections before completion

**F7: History/Undo**
- **Metric:** History access rate
- **Target:** >40% users access history within 30 days
- **Measurement:** History endpoint calls

**F8: Content Extraction**
- **Metric:** % inputs with HTML/Markdown detected
- **Target:** Track baseline (likely 10-20%)
- **Measurement:** Format detection in analysis metadata

**F9: Multi-Version Comparison**
- **Metric:** Comparison usage rate
- **Target:** >15% of users with 2+ history entries
- **Measurement:** Compare endpoint calls

### 8.2 System Health Metrics

**Performance:**
- P95 response time: <2s (no degradation vs baseline)
- Queue wait time: <5s average
- Memory usage: <500MB (current ~300MB)

**Reliability:**
- Uptime: >99.5%
- Error rate: <0.1%
- Cache hit rate: >40%

**User Satisfaction:**
- Feature usage adoption: >30% within 60 days
- Support tickets: No increase vs baseline
- App rating: Maintain or improve

### 8.3 Measurement Strategy

**Instrumentation:**
```typescript
// packages/backend/src/utils/analytics.ts (NEW FILE)

import { logger } from './logger.js';

class AnalyticsService {
  private metrics: Map<string, number> = new Map();

  track(event: string, metadata?: Record<string, any>): void {
    // Privacy-preserving analytics (no PII)
    const count = this.metrics.get(event) || 0;
    this.metrics.set(event, count + 1);

    logger.info({ event, ...metadata }, 'Analytics event');
  }

  getMetrics(): Record<string, number> {
    return Object.fromEntries(this.metrics.entries());
  }
}

export const analytics = new AnalyticsService();
```

**Usage:**
```typescript
// Track feature usage
analytics.track('export.markdown');
analytics.track('batch.submitted', { itemCount: 10 });
analytics.track('history.accessed');
analytics.track('queue.deduplication.hit');
```

**Reporting:**
- Daily aggregated metrics in logs
- Weekly summary in `/health/detailed`
- No external analytics services (privacy first)

---

## 9. Appendices

### Appendix A: API Endpoint Summary

#### New Endpoints (15 total)

**Export:**
- `POST /api/export` - Generate downloadable report

**Batch:**
- `POST /api/batch/analyze` - Submit batch job
- `GET /api/batch/:batchId` - Get batch status

**History:**
- `GET /api/history` - List recent analyses
- `GET /api/history/:id` - Get specific entry
- `DELETE /api/history/:id` - Delete entry
- `POST /api/history/compare` - Compare two versions

**Streaming:**
- `POST /api/analyse/stream` - Stream progressive results (SSE)

### Appendix B: Data Models

#### History Entry
```typescript
interface HistoryEntry {
  id: string;
  timestamp: number;
  text: string;
  textHash: string;
  analysisResult: AnalysisResult;
  metadata: {
    wordCount: number;
    version: number;
  };
}
```

#### Batch Job
```typescript
interface BatchJob {
  batchId: string;
  items: BatchItem[];
  status: 'queued' | 'processing' | 'completed' | 'partial' | 'failed';
  startedAt: number;
  completedAt?: number;
}
```

#### Queue Metadata
```typescript
interface QueueMetadata {
  position: number;
  estimatedWaitMs: number;
  queueSize: number;
  currentlyRunning: number;
}
```

### Appendix C: File Structure Changes

```
packages/backend/src/
├── routes/
│   ├── export.ts          (NEW)
│   ├── batch.ts           (NEW)
│   ├── history.ts         (NEW)
│   └── streamAnalyze.ts   (NEW)
├── services/
│   ├── batchProcessor.ts  (NEW)
│   ├── historyService.ts  (NEW)
│   └── exportService.ts   (EXISTS - wire to API)
├── utils/
│   ├── requestDeduplication.ts  (NEW)
│   ├── contentExtractor.ts      (NEW)
│   └── analytics.ts              (NEW)
└── data/
    └── history/           (NEW - created at runtime)
```

### Appendix D: Technology Stack Additions

| Feature | New Dependency | Size | Justification |
|---------|----------------|------|---------------|
| F8: HTML/MD Stripping | `jsdom` | ~15MB | Already used (DOMPurify) |
| F8: HTML/MD Stripping | `dompurify` | ~100KB | Already used |
| F11: PDF Export | `pdfkit` | ~500KB | Lighter than puppeteer |
| F6: SSE Streaming | `fastify-sse` | ~10KB | Native SSE support |

**Total New Dependencies:** 4 (~16MB)
**Acceptable:** Yes (all justified, minimal size impact)

---

## 10. Conclusion

This architectural enhancement plan delivers 15 pragmatic features across 4 phases, addressing all identified gaps from QA testing while maintaining VectorWrite's core principles of privacy, academic integrity, and offline-first operation.

### Key Takeaways

1. **Phase 1 (Quick Wins)** delivers 344 ROI with just 8 days of work
2. **Export capability** already exists in codebase, just needs API wiring
3. **No cloud dependencies** introduced (maintains offline-first)
4. **Academic integrity preserved** across all features
5. **File-based architecture** keeps system simple and portable

### Next Steps

1. **Review & Approve** this design document
2. **Prioritize** Phase 1 features for immediate implementation
3. **Assign** development resources
4. **Establish** metrics collection (analytics service)
5. **Begin** Sprint 1 with F4 (1 day feature)

### Long-Term Vision

By completing Phases 1-3 (12-19 weeks), VectorWrite will evolve from a single-analysis tool to a comprehensive writing companion with:
- Batch processing for productivity
- History tracking for learning
- Professional exports for portfolios
- Extensibility via plugins

All while remaining 100% offline, private, and academically sound.

---

**Document End**
