# VectorWrite Backend API

Production-level Node.js backend with Transformers.js for local AI writing assistance.

## Features

- **100% Offline** - All models run locally via ONNX
- **Academic Integrity** - Strict guardrails prevent long-form generation
- **CPU-Aware** - Async queues prevent overload
- **Chunking Support** - Handles long documents efficiently
- **Low Temperature** - Focused, deterministic outputs (temp: 0.3)
- **Short Outputs** - Max 40 tokens for rewrites

## Endpoints

### 1. POST `/api/analyse`

Analyze text for clarity, tone, reading level, and highlights.

**Request:**
```json
{
  "text": "Your document text here...",
  "options": {
    "includeReadability": true,
    "includeTone": true,
    "includeClarity": true,
    "includeStructure": true,
    "includeHighlights": true
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "readability": {
      "fleschKincaid": 8.5,
      "fleschReadingEase": 65.2,
      "gunningFog": 9.1,
      "grade": "8th grade",
      "difficulty": "standard",
      "issues": [
        {
          "type": "long_sentence",
          "sentence": "...",
          "position": { "start": 0, "end": 150 },
          "suggestion": "This sentence has 35 words. Consider breaking it into shorter sentences."
        }
      ]
    },
    "clarity": {
      "score": 72,
      "level": "good",
      "factors": ["2 readability issue(s) found"]
    },
    "tone": {
      "primary": "POSITIVE",
      "confidence": 0.89,
      "breakdown": {
        "POSITIVE": 0.89,
        "NEGATIVE": 0.11
      }
    },
    "structure": {
      "wordCount": 250,
      "sentenceCount": 15,
      "paragraphCount": 3,
      "avgSentenceLength": 16.7,
      "avgParagraphLength": 5,
      "sentenceVariety": 0.72
    },
    "highlights": [
      {
        "type": "readability",
        "count": 3,
        "message": "Found 3 readability issue(s)",
        "severity": "medium"
      }
    ]
  },
  "meta": {
    "processingTime": 450,
    "textLength": 1250,
    "wordCount": 250,
    "chunked": false,
    "chunkCount": 1
  }
}
```

**Features:**
- Flesch-Kincaid Grade Level
- Flesch Reading Ease
- Gunning Fog Index
- **Clarity scoring** (0-100 with level: excellent/good/fair/poor)
- Tone detection (positive/negative sentiment)
- Structure analysis (word count, sentence variety)
- Passive voice detection
- Long sentence detection
- Automated highlights
- **Long document chunking** (automatic for texts > 1000 chars)

---

### 2. POST `/api/rewriteSentence`

Rewrite a single sentence with strict academic integrity guardrails.

**GUARDRAILS:**
- Max 40 tokens output
- Temperature: 0.3 (low, focused)
- Blocks long-form prompts
- Validates input is a sentence, not a command
- Rejects instructional prompts

**Request:**
```json
{
  "sentence": "The research was conducted by the team in the laboratory.",
  "focus": "clarity"
}
```

**Focus options:** `clarity`, `conciseness`, `tone`, `grammar`

**Response:**
```json
{
  "success": true,
  "data": {
    "original": "The research was conducted by the team in the laboratory.",
    "rewritten": "The team conducted the research in the laboratory.",
    "focus": "clarity",
    "note": "This is a suggestion. Always review and revise in your own words."
  },
  "meta": {
    "maxTokens": 40,
    "temperature": 0.3
  }
}
```

**Academic Integrity:**
- Blocks prompts like "write my essay"
- Rejects multi-sentence inputs
- Validates against instructional language
- Enforces strict output limits

---

### 3. POST `/api/embedding`

Generate embeddings for semantic similarity and vector search.

**Request:**
```json
{
  "text": "Your text to embed"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "embedding": [0.123, -0.456, 0.789, ...],
    "dimensions": 384,
    "textLength": 25
  }
}
```

**Model:** `all-MiniLM-L6-v2` (384-dimensional embeddings)

---

### 4. POST `/api/embedding/batch`

Generate embeddings for multiple texts in a single request.

**Request:**
```json
{
  "texts": [
    "First sentence to embed",
    "Second sentence to embed",
    "Third sentence to embed"
  ]
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "embeddings": [[0.123, -0.456, ...], [0.234, -0.567, ...], ...],
    "count": 3,
    "dimensions": 384
  }
}
```

**Limits:** Max 10 texts per batch

---

### 5. POST `/api/feedback/sentence`

Get educational feedback on a sentence (explains issues, doesn't rewrite).

**Request:**
```json
{
  "sentence": "Your sentence here",
  "feedbackType": "clarity"
}
```

**Types:** `clarity`, `tone`, `grammar`, `structure`

---

### 5. POST `/api/feedback/compare`

Compare semantic similarity between original and revised sentences.

**Request:**
```json
{
  "original": "The research was conducted by the team.",
  "revised": "The team conducted the research."
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "similarity": 0.92,
    "interpretation": "Your revision maintains the core meaning while making changes."
  }
}
```

---

### 6. GET `/api/health`

Basic health check.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2025-01-26T10:30:00Z",
  "pipelines": {
    "ready": true
  }
}
```

---

### 7. GET `/api/health/detailed`

Detailed health with queue statistics.

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2025-01-26T10:30:00Z",
  "pipelines": {
    "ready": true
  },
  "queues": {
    "ml": {
      "queueSize": 2,
      "running": 1,
      "maxConcurrent": 1,
      "metrics": {
        "totalProcessed": 450,
        "totalFailed": 3,
        "avgProcessingTime": 320
      }
    },
    "analysis": {
      "queueSize": 0,
      "running": 1,
      "maxConcurrent": 2,
      "metrics": {
        "totalProcessed": 1200,
        "totalFailed": 5,
        "avgProcessingTime": 150
      }
    }
  },
  "system": {
    "uptime": 3600,
    "memory": {
      "rss": 256000000,
      "heapTotal": 180000000,
      "heapUsed": 150000000
    }
  }
}
```

---

## Error Responses

All errors follow this format:

```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": {} // optional
  }
}
```

**Error Codes:**
- `VALIDATION_ERROR` - Invalid input (400)
- `BLOCKED_PROMPT` - Academic integrity violation (400)
- `RATE_LIMIT_EXCEEDED` - Too many requests (429)
- `MODEL_ERROR` - AI model unavailable (503)
- `TIMEOUT` - Request took too long (504)
- `INTERNAL_ERROR` - Server error (500)

---

## Academic Integrity Guardrails

### Blocked Patterns

The system automatically blocks prompts containing:
- "write an essay/paper/article"
- "complete my assignment/homework"
- "generate a full/complete/entire..."
- "create an essay/paper/story"
- Multi-paragraph generation requests

### Output Limits

- **Max tokens:** 40 (strictly enforced)
- **Max characters:** 200
- **Temperature:** 0.3 (low, deterministic)
- **Examples:** ≤15 words

### Input Validation

- Rejects instructional prompts
- Validates sentence structure
- Blocks multi-sentence rewrites
- Enforces length limits

---

## Performance & CPU Management

### Async Queue System

Three independent queues with different concurrency:

1. **ML Queue** (Heavy tasks)
   - Text generation, classification
   - Max concurrent: 1
   - Timeout: 30s

2. **Analysis Queue** (Medium tasks)
   - Embeddings, similarity
   - Max concurrent: 2
   - Timeout: 15s

3. **Quick Queue** (Light tasks)
   - Readability, validation
   - Max concurrent: 3
   - Timeout: 5s

### Document Chunking

For texts > 1000 characters:
- Splits into overlapping chunks (100 char overlap)
- Processes chunks sequentially
- Maintains context at boundaries
- Max 20 chunks per request

---

## Models

| Task | Model | Size | Provider |
|------|-------|------|----------|
| Text Classification | DistilBERT-SST2 | ~250MB | Xenova |
| Text Generation | T5-Small | ~240MB | Xenova |
| Embeddings | all-MiniLM-L6-v2 | ~80MB | Xenova |

**Total:** ~570MB (downloaded once, cached locally)

---

## Configuration

See `packages/shared/src/constants/limits.ts` for:

- Token limits
- Generation config (temperature, top_k, etc.)
- Chunking config
- Rate limits
- Blocked patterns

---

## Development

```bash
# Install dependencies
pnpm install

# Start dev server
pnpm dev:backend

# Build for production
pnpm build:backend

# Run production
pnpm start
```

**Server:** http://localhost:3847

---

## Rate Limiting

- **Default:** 100 requests/minute
- **Batch operations:** 10 requests/minute

Exceeding limits returns `429 Too Many Requests`.

---

## Logging

Uses Pino for structured logging:

```typescript
logger.info('Model loaded');
logger.error('Generation failed:', error);
logger.debug('Task queued');
```

---

## Architecture

```
backend/
├── src/
│   ├── pipelines/       # ML model managers
│   │   ├── classifier.ts
│   │   ├── generator.ts
│   │   ├── embedder.ts
│   │   └── index.ts
│   ├── routes/          # API endpoints
│   │   ├── analyze.ts   # /analyse
│   │   ├── feedback.ts  # /rewriteSentence, /embedding
│   │   └── health.ts
│   ├── analyzers/       # Text analysis
│   │   └── readability.ts
│   ├── utils/           # Core utilities
│   │   ├── queue.ts     # Async queue system
│   │   ├── chunking.ts  # Document chunking
│   │   ├── validation.ts # Academic integrity
│   │   └── logger.ts
│   ├── middleware/      # Error handling
│   ├── server.ts        # Fastify app
│   └── index.ts         # Entry point
└── models/              # Cached ONNX models
```

---

## Security

- **Local-only:** No external API calls
- **CORS:** Restricted to localhost and Tauri
- **Rate limiting:** Built-in protection
- **Input validation:** Zod schemas + custom validators
- **Output sanitization:** Length limits, pattern blocking
- **Academic integrity:** Multi-layer guardrails

---

## Production Checklist

✅ Graceful model loading with caching
✅ Async queues for CPU management
✅ Document chunking for long texts
✅ Comprehensive error handling
✅ Academic integrity guardrails
✅ Rate limiting
✅ Structured logging
✅ Health monitoring endpoints
✅ Low temperature (0.3) for focused outputs
✅ Max 40 tokens for rewrites
✅ Input/output validation
✅ Queue timeout handling
