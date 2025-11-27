# VectorWrite Architecture Diagrams

**Companion Document to:** ARCHITECTURE-ENHANCEMENTS-2025.md
**Date:** 2025-01-27

## Diagram 1: Enhanced System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         TAURI FRONTEND (React)                      │
│  ┌────────────┐  ┌─────────────┐  ┌──────────────┐  ┌────────────┐│
│  │  Analysis  │  │   History   │  │    Batch     │  │   Export   ││
│  │    View    │  │   Browser   │  │   Manager    │  │   Dialog   ││
│  └─────┬──────┘  └──────┬──────┘  └──────┬───────┘  └─────┬──────┘│
│        │                │                 │                 │       │
└────────┼────────────────┼─────────────────┼─────────────────┼───────┘
         │                │                 │                 │
         │         HTTP/REST API + SSE      │                 │
         ▼                ▼                 ▼                 ▼
┌─────────────────────────────────────────────────────────────────────┐
│                        FASTIFY SERVER                                │
│  ┌────────────────────────────────────────────────────────────────┐ │
│  │                    MIDDLEWARE LAYER                             │ │
│  │  [Request Tracing] → [Sanitizer] → [Queue Headers] → [CORS]   │ │
│  └────────────────────────────────────────────────────────────────┘ │
│                                                                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐             │
│  │   Analyze    │  │   Batch      │  │   History    │             │
│  │   Routes     │  │   Routes     │  │   Routes     │             │
│  │              │  │              │  │              │             │
│  │ /analyse     │  │ /batch/*     │  │ /history/*   │             │
│  │ /analyse/    │  │              │  │              │             │
│  │   stream     │  │              │  │              │             │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘             │
│         │                 │                  │                      │
│         ▼                 ▼                  ▼                      │
│  ┌──────────────────────────────────────────────────────┐          │
│  │              REQUEST DEDUPLICATION LAYER             │          │
│  │  ┌─────────────────────────────────────────────────┐ │          │
│  │  │  SHA-256 Hash → Check Pending → Return/Create   │ │          │
│  │  └─────────────────────────────────────────────────┘ │          │
│  └──────────────────┬───────────────────────────────────┘          │
│                     │                                               │
│                     ▼                                               │
│  ┌────────────────────────────────────────────────────────────┐    │
│  │                   SERVICES LAYER                           │    │
│  │  ┌───────────┐  ┌──────────┐  ┌─────────┐  ┌──────────┐  │    │
│  │  │  Batch    │  │ History  │  │ Export  │  │ Progress │  │    │
│  │  │ Processor │  │ Service  │  │ Service │  │ Tracker  │  │    │
│  │  └─────┬─────┘  └────┬─────┘  └────┬────┘  └────┬─────┘  │    │
│  └────────┼─────────────┼─────────────┼────────────┼────────┘    │
│           │             │             │            │              │
│           ▼             ▼             ▼            ▼              │
│  ┌────────────────────────────────────────────────────────────┐   │
│  │                    ASYNC QUEUE SYSTEM                       │   │
│  │  ┌──────────┐  ┌────────────┐  ┌────────────┐             │   │
│  │  │ ML Queue │  │ Analysis   │  │ Quick      │             │   │
│  │  │ (max: 1) │  │ Queue      │  │ Queue      │             │   │
│  │  │          │  │ (max: 2)   │  │ (max: 3)   │             │   │
│  │  └─────┬────┘  └──────┬─────┘  └──────┬─────┘             │   │
│  └────────┼──────────────┼────────────────┼───────────────────┘   │
│           │              │                │                       │
│           ▼              ▼                ▼                       │
│  ┌────────────────────────────────────────────────────────────┐   │
│  │                    ML PIPELINES                             │   │
│  │  ┌────────────┐  ┌────────────┐  ┌────────────┐           │   │
│  │  │ Classifier │  │ Generator  │  │ Embedder   │           │   │
│  │  │ (DistilBERT)│  │ (T5-Small) │  │ (MiniLM)   │           │   │
│  │  └──────┬─────┘  └──────┬─────┘  └──────┬─────┘           │   │
│  └─────────┼────────────────┼────────────────┼────────────────┘   │
│            │                │                │                    │
│            ▼                ▼                ▼                    │
│  ┌────────────────────────────────────────────────────────────┐   │
│  │              TRANSFORMERS.JS (ONNX)                        │   │
│  │  ┌──────────────────────────────────────────────────────┐  │   │
│  │  │  Local Model Cache (./models/)                       │  │   │
│  │  │  - distilbert-sst2 (~250MB)                          │  │   │
│  │  │  - t5-small (~240MB)                                 │  │   │
│  │  │  - all-MiniLM-L6-v2 (~80MB)                          │  │   │
│  │  └──────────────────────────────────────────────────────┘  │   │
│  └────────────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────┘
         │                              │
         ▼                              ▼
┌─────────────────────┐      ┌──────────────────────┐
│   CACHE LAYER       │      │   FILE SYSTEM        │
│                     │      │                      │
│  - Readability      │      │  - History/          │
│  - Classification   │      │    (JSON files)      │
│  - Embeddings       │      │                      │
│  - Deduplication    │      │  - Exports/          │
│                     │      │    (MD/JSON/HTML)    │
│  (LRU + TTL)        │      │                      │
└─────────────────────┘      └──────────────────────┘
```

---

## Diagram 2: Request Deduplication Flow

```
┌────────────────────────────────────────────────────────────────────┐
│                   Concurrent Identical Requests                    │
└────────────────────────────────────────────────────────────────────┘
        │                    │                    │
        │ text: "ABC..."     │ text: "ABC..."     │ text: "ABC..."
        │ options: {...}     │ options: {...}     │ options: {...}
        ▼                    ▼                    ▼
┌────────────────────────────────────────────────────────────────────┐
│                     Request Deduplicator                           │
│                                                                    │
│  Step 1: Generate hash from (text + options)                      │
│  ┌─────────────────────────────────────────────────────┐          │
│  │  SHA-256("ABC..." + stringify(options))             │          │
│  │  → "7a3f8e9b..."                                    │          │
│  └─────────────────────────────────────────────────────┘          │
│                                                                    │
│  Step 2: Check pending map                                        │
│  ┌─────────────────────────────────────────────────────┐          │
│  │  pendingRequests.get("7a3f8e9b...")                 │          │
│  └─────────────────────────────────────────────────────┘          │
│                    │                                               │
│     ┌──────────────┴───────────────┐                              │
│     ▼                              ▼                              │
│  EXISTS?                        NOT FOUND?                        │
│     │                              │                              │
│     │                              │                              │
│     ▼                              ▼                              │
│  ┌─────────────────┐      ┌────────────────────┐                 │
│  │ RETURN EXISTING │      │ CREATE NEW PROMISE │                 │
│  │ PROMISE         │      │ & EXECUTE ANALYSIS │                 │
│  │                 │      │                    │                 │
│  │ subscribers++   │      │ subscribers = 1    │                 │
│  └─────────────────┘      └────────────────────┘                 │
│     │                              │                              │
│     │                              │ Start analysis               │
│     │                              ▼                              │
│     │                      ┌──────────────────┐                   │
│     │                      │ ML Pipeline      │                   │
│     │                      │ (2-5 seconds)    │                   │
│     │                      └────────┬─────────┘                   │
│     │                              │                              │
│     │                              │ Complete                     │
│     │                              ▼                              │
│     │                      ┌──────────────────┐                   │
│     │                      │ Store in pending │                   │
│     │                      │ map (TTL: 5s)    │                   │
│     │                      └────────┬─────────┘                   │
│     └──────────────────────────────┘                              │
│                                                                    │
└────────────────────────────────────────────────────────────────────┘
        │                    │                    │
        ▼                    ▼                    ▼
┌────────────────────────────────────────────────────────────────────┐
│                    Identical Results Returned                      │
│                                                                    │
│  Response 1: { data: {...}, meta: { deduplicated: false } }       │
│  Response 2: { data: {...}, meta: { deduplicated: true } }        │
│  Response 3: { data: {...}, meta: { deduplicated: true } }        │
└────────────────────────────────────────────────────────────────────┘

METRICS:
- 3 requests received
- 1 analysis performed
- 2 duplicates eliminated (66.7% deduplication rate)
- Total time: ~2-5s (vs 6-15s without deduplication)
```

---

## Diagram 3: Batch Processing Flow

```
┌──────────────────────────────────────────────────────────────┐
│                USER SUBMITS BATCH REQUEST                    │
│  POST /batch/analyze                                         │
│  {                                                           │
│    items: [                                                  │
│      { id: "doc1", text: "..." },                           │
│      { id: "doc2", text: "..." },                           │
│      { id: "doc3", text: "..." }                            │
│    ]                                                         │
│  }                                                           │
└────────────────────────┬─────────────────────────────────────┘
                         │
                         ▼
          ┌──────────────────────────────┐
          │   Batch Processor            │
          │   - Generate batchId         │
          │   - Initialize job state     │
          │   - Return immediate response│
          └──────────────┬───────────────┘
                         │
                         ▼
          ┌──────────────────────────────┐
          │   RESPONSE (Immediate)       │
          │   {                          │
          │     batchId: "uuid-1234",    │
          │     status: "queued",        │
          │     total: 3                 │
          │   }                          │
          └──────────────────────────────┘
                         │
                         │ (async processing begins)
                         ▼
          ┌──────────────────────────────────────────────┐
          │        Batch Queue (Sequential)              │
          │                                              │
          │  Process Item 1:                             │
          │  ┌────────────────────────────────────────┐  │
          │  │ Status: processing                     │  │
          │  │ Analyze "doc1"                         │  │
          │  │ → Readability, Tone, Clarity           │  │
          │  │ Status: completed                      │  │
          │  └────────────────────────────────────────┘  │
          │          ⏱ 2s                                │
          │                                              │
          │  Process Item 2:                             │
          │  ┌────────────────────────────────────────┐  │
          │  │ Status: processing                     │  │
          │  │ Analyze "doc2"                         │  │
          │  │ → Readability, Tone, Clarity           │  │
          │  │ Status: completed                      │  │
          │  └────────────────────────────────────────┘  │
          │          ⏱ 3s                                │
          │                                              │
          │  Process Item 3:                             │
          │  ┌────────────────────────────────────────┐  │
          │  │ Status: processing                     │  │
          │  │ Analyze "doc3"                         │  │
          │  │ → Error: timeout                       │  │
          │  │ Status: failed                         │  │
          │  └────────────────────────────────────────┘  │
          │          ⏱ 30s (timeout)                     │
          │                                              │
          │  Final Status: partial (2/3 completed)       │
          └──────────────────────────────────────────────┘
                         │
                         ▼
┌──────────────────────────────────────────────────────────────┐
│            USER POLLS FOR STATUS                             │
│  GET /batch/:batchId                                         │
│                                                              │
│  RESPONSE:                                                   │
│  {                                                           │
│    batchId: "uuid-1234",                                     │
│    status: "partial",                                        │
│    total: 3,                                                 │
│    completed: 2,                                             │
│    failed: 1,                                                │
│    results: [                                                │
│      {                                                       │
│        id: "doc1",                                           │
│        status: "completed",                                  │
│        data: { readability: {...}, tone: {...} }            │
│      },                                                      │
│      {                                                       │
│        id: "doc2",                                           │
│        status: "completed",                                  │
│        data: { readability: {...}, tone: {...} }            │
│      },                                                      │
│      {                                                       │
│        id: "doc3",                                           │
│        status: "failed",                                     │
│        error: { code: "TIMEOUT", message: "..." }           │
│      }                                                       │
│    ]                                                         │
│  }                                                           │
└──────────────────────────────────────────────────────────────┘
```

---

## Diagram 4: Progressive Results (SSE) Flow

```
┌────────────────────────────────────────────────────────────────┐
│                USER ANALYZES LONG DOCUMENT (5000 words)        │
│  POST /analyse/stream                                          │
│  { text: "Long document...", options: {...} }                 │
└────────────────────────┬───────────────────────────────────────┘
                         │
                         ▼
          ┌──────────────────────────────┐
          │  Document Chunker            │
          │  - Split into 5 chunks       │
          │  - 1000 chars each           │
          │  - 100 char overlap          │
          └──────────────┬───────────────┘
                         │
                         ▼
          ┌──────────────────────────────────────────────┐
          │     Establish SSE Connection                 │
          │     Content-Type: text/event-stream          │
          │     Connection: keep-alive                   │
          └──────────────┬───────────────────────────────┘
                         │
                         ▼
┌────────────────────────────────────────────────────────────────┐
│                 STREAMING EVENTS                               │
│                                                                │
│  T+0ms: event: started                                        │
│         data: { totalChunks: 5, estimatedTimeMs: 10000 }      │
│                                                                │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ UI: Show progress bar: [░░░░░] 0/5 chunks                │ │
│  └──────────────────────────────────────────────────────────┘ │
│                                                                │
│  T+2000ms: event: progress                                    │
│            data: {                                             │
│              chunkIndex: 0,                                    │
│              processed: 1,                                     │
│              total: 5,                                         │
│              result: { readability: {...}, tone: "POSITIVE" } │
│            }                                                   │
│                                                                │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ UI: Update progress: [█░░░░] 1/5 chunks                  │ │
│  │     Show partial result: "Chunk 1: Positive tone"        │ │
│  └──────────────────────────────────────────────────────────┘ │
│                                                                │
│  T+4000ms: event: progress                                    │
│            data: { chunkIndex: 1, processed: 2, total: 5, ... }│
│                                                                │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ UI: Update progress: [██░░░] 2/5 chunks                  │ │
│  └──────────────────────────────────────────────────────────┘ │
│                                                                │
│  T+6000ms: event: progress (chunk 3)                          │
│  T+8000ms: event: progress (chunk 4)                          │
│  T+10000ms: event: progress (chunk 5)                         │
│                                                                │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ UI: Progress: [█████] 5/5 chunks - Aggregating...        │ │
│  └──────────────────────────────────────────────────────────┘ │
│                                                                │
│  T+10500ms: event: completed                                  │
│             data: {                                            │
│               readability: { ... aggregated ... },             │
│               tone: { primary: "POSITIVE", confidence: 0.85 }, │
│               clarity: { score: 78, level: "good" },           │
│               highlights: [...]                                │
│             }                                                  │
│                                                                │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ UI: Show final results, close progress bar               │ │
│  └──────────────────────────────────────────────────────────┘ │
│                                                                │
│  Connection closed                                             │
└────────────────────────────────────────────────────────────────┘

FALLBACK (if SSE fails):
┌────────────────────────────────────────────────────────────────┐
│  POST /analyse (standard endpoint)                            │
│  - Wait for full analysis                                     │
│  - Return all results at once                                 │
│  - Show spinner until completion                              │
└────────────────────────────────────────────────────────────────┘
```

---

## Diagram 5: History & Version Comparison

```
┌────────────────────────────────────────────────────────────────┐
│                     ANALYSIS TIMELINE                          │
│                                                                │
│  Version 1 (Jan 20, 10:00)  →  Version 2 (Jan 20, 10:15)      │
│  Text: "The research was     Text: "The team conducted the    │
│         conducted by team"          research..."              │
│  Clarity: 65/100              Clarity: 78/100                  │
│  Passive voice: 1             Passive voice: 0                 │
│                                                                │
│                           ↓ (15 min later)                     │
│                                                                │
│  Version 3 (Jan 20, 10:30)                                     │
│  Text: "We conducted rigorous research..."                     │
│  Clarity: 82/100                                               │
│  Passive voice: 0                                              │
└────────────────────────────────────────────────────────────────┘
                         │
                         │ User requests comparison
                         ▼
┌────────────────────────────────────────────────────────────────┐
│           POST /history/compare                                │
│           { id1: "v1", id2: "v3" }                             │
└────────────────────────┬───────────────────────────────────────┘
                         │
                         ▼
          ┌──────────────────────────────┐
          │   History Service            │
          │   1. Load both versions      │
          │   2. Calculate deltas        │
          │   3. Compute improvements    │
          └──────────────┬───────────────┘
                         │
                         ▼
┌────────────────────────────────────────────────────────────────┐
│                    COMPARISON RESULT                           │
│                                                                │
│  ┌──────────────────────────────────────────────────────────┐ │
│  │ ORIGINAL (v1)                  │ REVISED (v3)            │ │
│  │────────────────────────────────┼─────────────────────────│ │
│  │ "The research was conducted    │ "We conducted rigorous  │ │
│  │  by team"                      │  research..."           │ │
│  │                                │                         │ │
│  │ Word Count: 6                  │ Word Count: 4           │ │
│  │ Clarity: 65/100               │ Clarity: 82/100 ↑17    │ │
│  │ Reading Ease: 60              │ Reading Ease: 75 ↑15   │ │
│  │ Passive Voice: 1              │ Passive Voice: 0 ✓     │ │
│  └──────────────────────────────────────────────────────────┘ │
│                                                                │
│  IMPROVEMENTS:                                                 │
│  ✓ Clarity improved by 17 points                              │
│  ✓ Eliminated passive voice                                   │
│  ✓ More concise (25% fewer words)                             │
│  ✓ Improved readability score                                 │
│                                                                │
│  TREND: ↗ Improving over time                                 │
└────────────────────────────────────────────────────────────────┘

FILE SYSTEM STORAGE:
./data/history/
├── analysis_1737368400000_abc123.json  (v1 - Jan 20 10:00)
├── analysis_1737369300000_def456.json  (v2 - Jan 20 10:15)
└── analysis_1737370200000_ghi789.json  (v3 - Jan 20 10:30)

Each file contains:
{
  "id": "analysis_1737368400000_abc123",
  "timestamp": 1737368400000,
  "text": "The research was conducted by team",
  "textHash": "7a3f8e9b...",
  "analysisResult": {
    "readability": {...},
    "clarity": { "score": 65, "level": "good" },
    "tone": {...}
  },
  "metadata": {
    "wordCount": 6,
    "version": 1
  }
}
```

---

## Diagram 6: Data Flow - Complete Request Lifecycle

```
┌─────────────────────────────────────────────────────────────────────┐
│                          CLIENT REQUEST                             │
│  POST /api/analyse                                                  │
│  { text: "Sample text...", options: { includeTone: true } }        │
└────────────────────────┬────────────────────────────────────────────┘
                         │
                         ▼
          ┌──────────────────────────────────┐
          │   MIDDLEWARE PIPELINE            │
          │   1. Request Tracing (add ID)    │
          │   2. Input Sanitization          │
          │   3. Rate Limiting (100/min)     │
          │   4. CORS Validation             │
          └──────────────┬───────────────────┘
                         │
                         ▼
          ┌──────────────────────────────────┐
          │   ROUTE HANDLER                  │
          │   - Zod validation               │
          │   - Academic integrity check     │
          │   - Word count validation        │
          └──────────────┬───────────────────┘
                         │
                         ▼
          ┌──────────────────────────────────┐
          │   REQUEST DEDUPLICATION          │
          │   hash = SHA256(text + options)  │
          │   if (pending[hash]) return      │
          └──────────────┬───────────────────┘
                         │
                         ▼
          ┌──────────────────────────────────┐
          │   CONTENT EXTRACTION             │
          │   - Detect format (HTML/MD/plain)│
          │   - Strip markup                 │
          │   - Normalize whitespace         │
          └──────────────┬───────────────────┘
                         │
                         ▼
          ┌──────────────────────────────────────────┐
          │   CHUNKING (if text > 1000 chars)        │
          │   - Split into overlapping chunks        │
          │   - Max 20 chunks                        │
          └──────────────┬───────────────────────────┘
                         │
                         ▼
          ┌──────────────────────────────────────────────────┐
          │              PARALLEL ANALYSIS                    │
          │  ┌─────────────────────────────────────────────┐ │
          │  │ QUICK QUEUE (concurrent: 3)                 │ │
          │  │ ┌─────────────────────────────────────────┐ │ │
          │  │ │ Readability Analysis (synchronous)      │ │ │
          │  │ │ - Flesch-Kincaid                        │ │ │
          │  │ │ - Gunning Fog                           │ │ │
          │  │ │ - Passive voice detection               │ │ │
          │  │ │ - Check cache first                     │ │ │
          │  │ └─────────────────────────────────────────┘ │ │
          │  └─────────────────────────────────────────────┘ │
          │                                                   │
          │  ┌─────────────────────────────────────────────┐ │
          │  │ ML QUEUE (concurrent: 1)                    │ │
          │  │ ┌─────────────────────────────────────────┐ │ │
          │  │ │ Tone Classification (ML)                │ │ │
          │  │ │ - DistilBERT pipeline                   │ │ │
          │  │ │ - Aggregate chunks if needed            │ │ │
          │  │ │ - Graceful degradation on timeout       │ │ │
          │  │ └─────────────────────────────────────────┘ │ │
          │  └─────────────────────────────────────────────┘ │
          │                                                   │
          │  ┌─────────────────────────────────────────────┐ │
          │  │ DERIVED METRICS (computed from above)       │ │
          │  │ - Clarity score (from readability)          │ │
          │  │ - Structure analysis (counts)               │ │
          │  │ - Highlights (aggregated issues)            │ │
          │  └─────────────────────────────────────────────┘ │
          └──────────────┬────────────────────────────────────┘
                         │
                         ▼
          ┌──────────────────────────────────┐
          │   RESULT AGGREGATION             │
          │   - Merge chunk results          │
          │   - Weight by chunk length       │
          │   - Generate highlights          │
          └──────────────┬───────────────────┘
                         │
                         ▼
          ┌──────────────────────────────────┐
          │   CACHING                        │
          │   - Store readability result     │
          │   - Cache TTL: 15 minutes        │
          └──────────────┬───────────────────┘
                         │
                         ▼
          ┌──────────────────────────────────┐
          │   HISTORY SAVE (optional)        │
          │   - Write to file system         │
          │   - Trigger cleanup if needed    │
          └──────────────┬───────────────────┘
                         │
                         ▼
          ┌──────────────────────────────────┐
          │   RESPONSE SERIALIZATION         │
          │   - Wrap in ApiResponse          │
          │   - Add metadata (timing, etc)   │
          │   - Add queue headers            │
          └──────────────┬───────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────────────┐
│                          CLIENT RESPONSE                            │
│  {                                                                  │
│    "success": true,                                                 │
│    "data": {                                                        │
│      "readability": {...},                                          │
│      "tone": {...},                                                 │
│      "clarity": {...},                                              │
│      "highlights": [...]                                            │
│    },                                                               │
│    "meta": {                                                        │
│      "processingTime": 450,                                         │
│      "textLength": 250,                                             │
│      "chunked": false,                                              │
│      "degraded": false,                                             │
│      "queueInfo": { "position": 0, "estimatedWaitMs": 0 }          │
│    }                                                                │
│  }                                                                  │
└─────────────────────────────────────────────────────────────────────┘

TOTAL TIME: ~450ms
- Validation: 5ms
- Deduplication check: 2ms
- Readability (cached): 10ms
- ML Classification: 400ms
- Aggregation: 20ms
- Response: 13ms
```

---

## Diagram 7: Technology Stack Evolution

### Current State
```
┌─────────────────────────────────────────────┐
│             CURRENT STACK                   │
├─────────────────────────────────────────────┤
│ Frontend    │ Tauri + React                 │
│ Backend     │ Node.js + Fastify             │
│ ML          │ Transformers.js (ONNX)        │
│ Models      │ DistilBERT, T5, MiniLM        │
│ Storage     │ File System (models)          │
│ Cache       │ LRU Cache (in-memory)         │
│ Validation  │ Zod schemas                   │
│ Security    │ DOMPurify, input sanitization │
└─────────────────────────────────────────────┘
        Total Bundle: ~570MB (models)
        Memory Usage: ~300MB
        Dependencies: ~25 packages
```

### After Phase 1-2 Enhancements
```
┌─────────────────────────────────────────────┐
│          ENHANCED STACK (Phase 1-2)         │
├─────────────────────────────────────────────┤
│ Frontend    │ Tauri + React                 │
│             │ + EventSource (SSE)           │
│             │ + History UI components       │
├─────────────────────────────────────────────┤
│ Backend     │ Node.js + Fastify             │
│             │ + fastify-sse (streaming)     │
│             │ + Request deduplication       │
├─────────────────────────────────────────────┤
│ ML          │ Transformers.js (ONNX)        │
│             │ (no changes)                  │
├─────────────────────────────────────────────┤
│ Storage     │ File System                   │
│             │ + History service (JSON)      │
│             │ + Export files                │
├─────────────────────────────────────────────┤
│ Cache       │ LRU Cache (in-memory)         │
│             │ + Deduplication cache (5s TTL)│
├─────────────────────────────────────────────┤
│ Content     │ DOMPurify                     │
│ Extraction  │ + jsdom (HTML parsing)        │
│             │ + Markdown stripper           │
├─────────────────────────────────────────────┤
│ Services    │ Batch Processor               │
│             │ History Service               │
│             │ Export Service (existing)     │
└─────────────────────────────────────────────┘
        Total Bundle: ~586MB (+16MB)
        Memory Usage: ~350MB (+50MB)
        Dependencies: ~29 packages (+4)

        NEW CAPABILITIES:
        ✓ Batch processing
        ✓ Progressive results
        ✓ History tracking
        ✓ Content extraction
        ✓ Request deduplication
        ✓ Multi-format export
```

### After Phase 3 (Advanced Features)
```
┌─────────────────────────────────────────────┐
│          FULL STACK (Phase 3)               │
├─────────────────────────────────────────────┤
│ Frontend    │ Tauri + React                 │
│             │ + Plugin UI                   │
│             │ + PDF viewer                  │
├─────────────────────────────────────────────┤
│ Backend     │ Node.js + Fastify             │
│             │ + Plugin system (VM2)         │
├─────────────────────────────────────────────┤
│ Export      │ Markdown, JSON, HTML          │
│             │ + pdfkit (PDF generation)     │
├─────────────────────────────────────────────┤
│ Cache       │ In-memory + File-based        │
│             │ (persistent cache)            │
├─────────────────────────────────────────────┤
│ Plugin API  │ Custom analyzers              │
│             │ User-defined rules            │
│             │ Sandboxed execution           │
└─────────────────────────────────────────────┘
        Total Bundle: ~587MB (+1MB)
        Memory Usage: ~400MB (+50MB)
        Dependencies: ~32 packages (+3)
```

---

**Document End**

These diagrams complement the main architecture document and provide visual reference for implementation teams.
