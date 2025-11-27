# VectorWrite New API Specifications

**Version:** 1.0
**Date:** 2025-01-27
**Status:** Proposed Design

This document specifies all new API endpoints for the enhancement features.

---

## Table of Contents

1. [Export Endpoints](#1-export-endpoints)
2. [Batch Processing Endpoints](#2-batch-processing-endpoints)
3. [History Endpoints](#3-history-endpoints)
4. [Streaming Endpoints](#4-streaming-endpoints)
5. [Enhanced Existing Endpoints](#5-enhanced-existing-endpoints)

---

## 1. Export Endpoints

### POST /api/export

Generate and download analysis report in various formats.

#### Request

```typescript
{
  format: 'markdown' | 'json' | 'html';
  data: {
    title: string;
    wordCount: number;
    originalText?: string;  // Optional, controlled by includeOriginal
    readability?: ReadabilityResult;
    structure?: DocumentStructure;
    clarity?: {
      score: number;
      level: 'excellent' | 'good' | 'fair' | 'poor';
      factors: string[];
    };
    tone?: {
      primary: string;
      confidence: number;
      breakdown: Record<string, number>;
    };
    highlights?: Array<{
      type: string;
      message: string;
      severity: 'high' | 'medium' | 'low';
    }>;
  };
  includeOriginal?: boolean;  // Default: false
}
```

#### Response

**Success (200):**
- Content-Type: `text/markdown`, `application/json`, or `text/html`
- Content-Disposition: `attachment; filename="vectorwrite-analysis-{timestamp}.{ext}"`
- Body: File content as string

**Error (400):**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid format specified"
  }
}
```

**Error (500):**
```json
{
  "success": false,
  "error": {
    "code": "EXPORT_ERROR",
    "message": "Failed to generate export"
  }
}
```

#### Example

```bash
curl -X POST http://localhost:3847/api/export \
  -H "Content-Type: application/json" \
  -d '{
    "format": "markdown",
    "data": {
      "title": "My Essay Draft",
      "wordCount": 250,
      "readability": {
        "fleschKincaid": 8.5,
        "fleschReadingEase": 65.2
      },
      "clarity": {
        "score": 78,
        "level": "good",
        "factors": []
      }
    },
    "includeOriginal": false
  }' \
  --output analysis.md
```

---

## 2. Batch Processing Endpoints

### POST /api/batch/analyze

Submit a batch of documents for analysis.

#### Request

```typescript
{
  items: Array<{
    id: string;           // Client-provided unique identifier
    text: string;         // Document text (max 5000 chars)
    options?: {           // Same as /analyse endpoint
      includeReadability?: boolean;
      includeTone?: boolean;
      includeClarity?: boolean;
      includeStructure?: boolean;
      includeHighlights?: boolean;
    };
  }>;
  priority?: 'normal' | 'high';  // Default: 'normal' (not implemented in v1)
}
```

**Constraints:**
- Minimum items: 1
- Maximum items: 20
- Each text max length: 5000 characters

#### Response

**Success (200):**
```json
{
  "success": true,
  "data": {
    "batchId": "uuid-v4-string",
    "status": "queued",
    "total": 10,
    "completed": 0,
    "failed": 0,
    "estimatedCompletionMs": 20000
  },
  "meta": {
    "submittedAt": 1737368400000
  }
}
```

**Error (400):**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Batch size exceeds maximum of 20 items"
  }
}
```

#### Example

```bash
curl -X POST http://localhost:3847/api/batch/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "items": [
      {
        "id": "doc1",
        "text": "First document text...",
        "options": { "includeTone": true }
      },
      {
        "id": "doc2",
        "text": "Second document text..."
      }
    ]
  }'
```

---

### GET /api/batch/:batchId

Get status and results of a batch job.

#### Request

No body. Batch ID in URL path.

#### Response

**Success (200):**
```json
{
  "success": true,
  "data": {
    "batchId": "uuid-v4-string",
    "status": "processing" | "completed" | "partial" | "failed",
    "total": 10,
    "completed": 7,
    "failed": 1,
    "results": [
      {
        "id": "doc1",
        "status": "completed",
        "data": {
          "readability": { /* ReadabilityResult */ },
          "tone": { /* ToneResult */ },
          "clarity": { /* ClarityResult */ }
        }
      },
      {
        "id": "doc2",
        "status": "processing"
      },
      {
        "id": "doc3",
        "status": "failed",
        "error": {
          "code": "TIMEOUT",
          "message": "Analysis timed out after 30 seconds"
        }
      }
    ],
    "meta": {
      "startedAt": 1737368400000,
      "completedAt": 1737368425000,
      "duration": 25000
    }
  }
}
```

**Status Values:**
- `queued` - Job submitted, not yet processing
- `processing` - Currently processing items
- `completed` - All items completed successfully
- `partial` - Some items failed, some succeeded
- `failed` - All items failed

**Item Status Values:**
- `pending` - Not yet started
- `processing` - Currently being analyzed
- `completed` - Successfully analyzed
- `failed` - Analysis failed

**Error (404):**
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "Batch job not found"
  }
}
```

#### Example

```bash
curl http://localhost:3847/api/batch/abc-123-def-456
```

---

## 3. History Endpoints

### GET /api/history

List recent analysis history.

#### Request

Query Parameters:
- `limit` (optional): Number of entries to return (default: 20, max: 100)

#### Response

**Success (200):**
```json
{
  "success": true,
  "data": {
    "entries": [
      {
        "id": "analysis_1737368400000_abc123",
        "timestamp": 1737368400000,
        "wordCount": 250,
        "version": 1,
        "preview": "The research was conducted by the team in the laboratory. We analyzed..." // First 100 chars
      },
      {
        "id": "analysis_1737368450000_def456",
        "timestamp": 1737368450000,
        "wordCount": 245,
        "version": 2,
        "preview": "The team conducted the research in the laboratory. Our analysis showed..."
      }
    ],
    "total": 15,
    "limit": 20
  }
}
```

#### Example

```bash
curl http://localhost:3847/api/history?limit=10
```

---

### GET /api/history/:id

Get a specific history entry with full analysis results.

#### Request

No body. History ID in URL path.

#### Response

**Success (200):**
```json
{
  "success": true,
  "data": {
    "id": "analysis_1737368400000_abc123",
    "timestamp": 1737368400000,
    "text": "The research was conducted by the team in the laboratory...",
    "textHash": "7a3f8e9b1c2d...",
    "analysisResult": {
      "readability": { /* Full ReadabilityResult */ },
      "tone": { /* Full ToneResult */ },
      "clarity": { /* Full ClarityResult */ },
      "highlights": [ /* Highlights */ ]
    },
    "metadata": {
      "wordCount": 250,
      "version": 1
    }
  }
}
```

**Error (404):**
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "History entry not found"
  }
}
```

#### Example

```bash
curl http://localhost:3847/api/history/analysis_1737368400000_abc123
```

---

### DELETE /api/history/:id

Delete a history entry.

#### Request

No body. History ID in URL path.

#### Response

**Success (200):**
```json
{
  "success": true,
  "data": {
    "deleted": true
  }
}
```

**Error (404):**
```json
{
  "success": false,
  "error": {
    "code": "NOT_FOUND",
    "message": "History entry not found"
  }
}
```

#### Example

```bash
curl -X DELETE http://localhost:3847/api/history/analysis_1737368400000_abc123
```

---

### POST /api/history/compare

Compare two history entries.

#### Request

```typescript
{
  id1: string;  // First history entry ID
  id2: string;  // Second history entry ID (more recent)
}
```

#### Response

**Success (200):**
```json
{
  "success": true,
  "data": {
    "original": {
      "id": "analysis_1737368400000_abc123",
      "timestamp": 1737368400000,
      "text": "The research was conducted by the team...",
      "analysisResult": { /* Full analysis */ },
      "metadata": {
        "wordCount": 250,
        "version": 1
      }
    },
    "revised": {
      "id": "analysis_1737368500000_def456",
      "timestamp": 1737368500000,
      "text": "The team conducted the research...",
      "analysisResult": { /* Full analysis */ },
      "metadata": {
        "wordCount": 245,
        "version": 2
      }
    },
    "changes": {
      "wordCountDelta": -5,
      "clarityImprovement": 13,  // Points improved
      "readabilityImprovement": 8.5
    },
    "improvements": [
      "Clarity improved by 13 points",
      "Eliminated passive voice",
      "More concise (5 fewer words)",
      "Readability score increased by 8.5 points"
    ]
  }
}
```

**Error (400):**
```json
{
  "success": false,
  "error": {
    "code": "COMPARISON_ERROR",
    "message": "One or both entries not found"
  }
}
```

#### Example

```bash
curl -X POST http://localhost:3847/api/history/compare \
  -H "Content-Type: application/json" \
  -d '{
    "id1": "analysis_1737368400000_abc123",
    "id2": "analysis_1737368500000_def456"
  }'
```

---

## 4. Streaming Endpoints

### POST /api/analyse/stream

Stream analysis results for long documents using Server-Sent Events (SSE).

#### Request

Same as `/api/analyse` endpoint:
```typescript
{
  text: string;
  options?: {
    includeReadability?: boolean;
    includeTone?: boolean;
    includeClarity?: boolean;
    includeStructure?: boolean;
    includeHighlights?: boolean;
  };
}
```

#### Response

**Content-Type:** `text/event-stream`

**Event Stream:**

```
event: started
data: {"totalChunks":5,"estimatedTimeMs":10000}

event: progress
data: {"chunkIndex":0,"processed":1,"total":5,"result":{"readability":{...},"tone":{...}}}

event: progress
data: {"chunkIndex":1,"processed":2,"total":5,"result":{"readability":{...},"tone":{...}}}

event: progress
data: {"chunkIndex":2,"processed":3,"total":5,"result":{"readability":{...},"tone":{...}}}

event: progress
data: {"chunkIndex":3,"processed":4,"total":5,"result":{"readability":{...},"tone":{...}}}

event: progress
data: {"chunkIndex":4,"processed":5,"total":5,"result":{"readability":{...},"tone":{...}}}

event: completed
data: {"readability":{...},"tone":{...},"clarity":{...},"highlights":[...]}
```

**Event Types:**

1. **started** - Sent immediately when processing begins
   ```json
   {
     "totalChunks": 5,
     "estimatedTimeMs": 10000
   }
   ```

2. **progress** - Sent after each chunk completes
   ```json
   {
     "chunkIndex": 0,
     "processed": 1,
     "total": 5,
     "result": {
       "readability": { /* Chunk-specific results */ },
       "tone": { /* Chunk-specific results */ }
     }
   }
   ```

3. **completed** - Sent when all chunks are done (aggregated results)
   ```json
   {
     "readability": { /* Aggregated results */ },
     "tone": { /* Aggregated results */ },
     "clarity": { /* Overall clarity */ },
     "highlights": [ /* All highlights */ ]
   }
   ```

4. **error** - Sent if processing fails
   ```json
   {
     "code": "ANALYSIS_ERROR",
     "message": "Failed to analyze chunk 3"
   }
   ```

#### Client-Side Example (JavaScript)

```javascript
const eventSource = new EventSource('/api/analyse/stream', {
  method: 'POST',
  body: JSON.stringify({ text: longDocument, options: {} })
});

eventSource.addEventListener('started', (e) => {
  const data = JSON.parse(e.data);
  console.log(`Processing ${data.totalChunks} chunks...`);
});

eventSource.addEventListener('progress', (e) => {
  const data = JSON.parse(e.data);
  console.log(`Progress: ${data.processed}/${data.total}`);
  // Update UI with partial results
});

eventSource.addEventListener('completed', (e) => {
  const data = JSON.parse(e.data);
  console.log('Analysis complete!', data);
  eventSource.close();
});

eventSource.addEventListener('error', (e) => {
  const data = JSON.parse(e.data);
  console.error('Error:', data.message);
  eventSource.close();
});
```

**Fallback:** If SSE is unavailable, use standard `/api/analyse` endpoint.

---

## 5. Enhanced Existing Endpoints

### POST /api/analyse (Enhanced)

Existing endpoint with new metadata fields.

#### New Response Fields

**Deduplication Info:**
```json
{
  "success": true,
  "data": { /* Existing analysis results */ },
  "meta": {
    "processingTime": 450,
    "textLength": 250,
    "wordCount": 250,
    "chunked": false,
    "chunkCount": 1,
    "degraded": false,
    "degradedOperations": [],

    // NEW FIELDS
    "deduplicated": false,        // Was this a cache hit?
    "inputFormat": "plain",       // Detected format: "plain" | "html" | "markdown"
    "originalLength": 250,        // Length before format stripping
    "extractedLength": 250,       // Length after stripping
    "queueInfo": {                // Queue position info
      "position": 0,
      "estimatedWaitMs": 0,
      "queuedAt": "2025-01-27T10:00:00Z"
    }
  }
}
```

**Backward Compatibility:** All new fields are optional additions. Existing clients will continue to work.

---

### Enhanced Error Responses

#### Rate Limit Error (429) - Enhanced

**Previous:**
```json
{
  "success": false,
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Too many requests"
  }
}
```

**Enhanced (NEW):**
```json
{
  "success": false,
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Rate limit exceeded. Please retry in 15 seconds.",
    "retryAfterSeconds": 15,
    "limit": 100,
    "windowSeconds": 60
  }
}
```

**Response Headers (NEW):**
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1737368415
Retry-After: 15
```

---

## API Versioning Strategy

**Current Approach:** No versioning (single version)

**Future Strategy (if needed):**
- Version in URL: `/api/v1/analyse`, `/api/v2/analyse`
- Maintain v1 for backward compatibility
- Deprecation warnings in response headers

**For Now:**
- All enhancements are backward compatible
- New fields are optional additions
- No breaking changes to existing endpoints

---

## Common Response Patterns

### Success Response

```typescript
interface ApiResponse<T> {
  success: true;
  data: T;
  meta?: {
    processingTime: number;
    // ... other metadata
  };
}
```

### Error Response

```typescript
interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    field?: string;         // For validation errors
    details?: Record<string, any>;
  };
}
```

### Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `VALIDATION_ERROR` | 400 | Invalid request body |
| `INSUFFICIENT_WORDS` | 400 | Text too short |
| `BLOCKED_PROMPT` | 400 | Academic integrity violation |
| `INVALID_INPUT` | 400 | Malformed input |
| `NOT_FOUND` | 404 | Resource not found |
| `RATE_LIMIT_EXCEEDED` | 429 | Too many requests |
| `INTERNAL_ERROR` | 500 | Server error |
| `PROCESSING_ERROR` | 500 | Analysis failed |
| `EXPORT_ERROR` | 500 | Export generation failed |
| `TIMEOUT` | 504 | Request timed out |

---

## Rate Limits

### Default Limits

| Endpoint | Limit | Window |
|----------|-------|--------|
| `/api/analyse` | 100 requests | 1 minute |
| `/api/analyse/stream` | 50 requests | 1 minute |
| `/api/batch/analyze` | 10 requests | 1 minute |
| `/api/rewriteSentence` | 100 requests | 1 minute |
| `/api/export` | 50 requests | 1 minute |
| `/api/history/*` | 200 requests | 1 minute |

### Rate Limit Headers

All responses include:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1737368460
```

---

## Authentication & Authorization

**Current:** None (desktop app, local-only)

**Future Considerations:**
- API key for multi-user scenarios
- Session tokens for Tauri app
- OAuth for cloud sync (if ever implemented)

**For Now:** All endpoints are public on localhost.

---

## CORS Configuration

**Allowed Origins:**
- `http://localhost:*`
- `tauri://localhost`
- Custom ports (configurable via env)

**Allowed Methods:**
- GET, POST, DELETE

**Allowed Headers:**
- Content-Type, Authorization (future)

---

## Testing Examples

### Integration Test Suite

```typescript
describe('Export API', () => {
  it('should export analysis as markdown', async () => {
    const response = await fetch('/api/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        format: 'markdown',
        data: {
          title: 'Test',
          wordCount: 100,
          readability: { fleschKincaid: 8.5 }
        }
      })
    });

    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toBe('text/markdown');
    const content = await response.text();
    expect(content).toContain('# Writing Analysis Report');
  });
});

describe('Batch API', () => {
  it('should submit batch and return batch ID', async () => {
    const response = await fetch('/api/batch/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: [
          { id: 'doc1', text: 'Sample text 1' },
          { id: 'doc2', text: 'Sample text 2' }
        ]
      })
    });

    const result = await response.json();
    expect(result.success).toBe(true);
    expect(result.data.batchId).toBeDefined();
    expect(result.data.status).toBe('queued');
  });

  it('should get batch status', async () => {
    // ... submit batch first
    const response = await fetch(`/api/batch/${batchId}`);
    const result = await response.json();

    expect(result.success).toBe(true);
    expect(result.data.results).toBeInstanceOf(Array);
  });
});
```

---

## Changelog

### Version 1.0 (Proposed - 2025-01-27)

**New Endpoints:**
- `POST /api/export` - Export analysis results
- `POST /api/batch/analyze` - Submit batch job
- `GET /api/batch/:batchId` - Get batch status
- `GET /api/history` - List history
- `GET /api/history/:id` - Get history entry
- `DELETE /api/history/:id` - Delete history entry
- `POST /api/history/compare` - Compare versions
- `POST /api/analyse/stream` - Streaming analysis (SSE)

**Enhanced Endpoints:**
- `POST /api/analyse` - Added queue info, deduplication metadata

**Enhanced Errors:**
- 429 Rate Limit - Added retry-after info, headers

---

## Migration Guide

### For Frontend Developers

**Adopting New Features:**

1. **Export:**
   ```typescript
   // Old: No export capability

   // New:
   const exportAnalysis = async (data) => {
     const response = await fetch('/api/export', {
       method: 'POST',
       body: JSON.stringify({ format: 'markdown', data })
     });
     const blob = await response.blob();
     // ... download logic
   };
   ```

2. **Batch Analysis:**
   ```typescript
   // Old: Loop over documents, analyze one by one
   for (const doc of documents) {
     await analyzeDocument(doc);
   }

   // New: Submit batch
   const { data: { batchId } } = await fetch('/api/batch/analyze', {
     method: 'POST',
     body: JSON.stringify({ items: documents })
   }).then(r => r.json());

   // Poll for results
   const pollBatch = async () => {
     const { data } = await fetch(`/api/batch/${batchId}`).then(r => r.json());
     if (data.status === 'completed') return data.results;
     await sleep(1000);
     return pollBatch();
   };
   ```

3. **Progressive Results:**
   ```typescript
   // Old: Wait for full response
   const result = await analyzeDocument(text);

   // New: Stream partial results
   const eventSource = new EventSource('/api/analyse/stream');
   eventSource.addEventListener('progress', (e) => {
     updateUI(JSON.parse(e.data));
   });
   ```

**Backward Compatibility:**
- All existing endpoints work unchanged
- New metadata fields are optional
- No breaking changes

---

**Document End**

For implementation details, see:
- `ARCHITECTURE-ENHANCEMENTS-2025.md` - Full design
- `ARCHITECTURE-DIAGRAMS.md` - Visual reference
- Existing `packages/backend/API.md` - Current API docs
