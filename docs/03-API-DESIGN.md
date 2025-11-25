# API Design

## Base URL

```
http://localhost:3847/api
```

Port 3847 chosen to avoid common port conflicts.

---

## Endpoints

### Health Check

```
GET /api/health
```

**Response:**
```json
{
  "status": "ok",
  "version": "1.0.0",
  "models": {
    "classifier": "ready",
    "generator": "ready",
    "embedder": "ready"
  },
  "uptime": 12345
}
```

---

### Analyze Text

```
POST /api/analyze
```

Full analysis of submitted text. Returns readability metrics, tone classification, and structural analysis.

**Request:**
```json
{
  "text": "The student submitted their essay...",
  "options": {
    "includeReadability": true,
    "includeTone": true,
    "includeStructure": true
  }
}
```

**Validation:**
- `text`: Required, string, 1-5000 characters
- `options`: Optional, defaults to all true

**Response:**
```json
{
  "success": true,
  "data": {
    "readability": {
      "fleschKincaid": 8.2,
      "fleschReadingEase": 65.4,
      "gunningFog": 10.1,
      "avgSentenceLength": 18.5,
      "avgSyllablesPerWord": 1.45,
      "complexWordRatio": 0.12,
      "passiveVoiceCount": 3,
      "grade": "8th grade",
      "difficulty": "standard"
    },
    "tone": {
      "primary": "formal",
      "confidence": 0.87,
      "breakdown": {
        "formal": 0.87,
        "casual": 0.08,
        "academic": 0.05
      }
    },
    "structure": {
      "sentenceCount": 12,
      "paragraphCount": 3,
      "avgParagraphLength": 4,
      "sentenceVariety": 0.72
    },
    "issues": [
      {
        "type": "long_sentence",
        "sentence": "The very long sentence that...",
        "position": { "start": 45, "end": 156 },
        "suggestion": "This sentence has 32 words. Consider breaking it into shorter sentences."
      }
    ]
  },
  "meta": {
    "processingTime": 234,
    "textLength": 1250
  }
}
```

---

### Get Sentence Feedback

```
POST /api/feedback/sentence
```

Get focused feedback for a single sentence. This is the primary feedback mechanism.

**Request:**
```json
{
  "sentence": "The data was analyzed by the researchers.",
  "context": "Previous sentence for context...",
  "feedbackType": "clarity"
}
```

**Validation:**
- `sentence`: Required, 1-500 characters
- `context`: Optional, max 200 characters
- `feedbackType`: One of `clarity`, `tone`, `grammar`, `structure`

**Response:**
```json
{
  "success": true,
  "data": {
    "original": "The data was analyzed by the researchers.",
    "feedbackType": "clarity",
    "issues": [
      {
        "type": "passive_voice",
        "explanation": "This sentence uses passive voice ('was analyzed'). Active voice often makes writing clearer and more direct.",
        "example": "Consider: 'The researchers analyzed the data.'",
        "learnMore": "Active voice puts the subject first, making it clear who performs the action."
      }
    ],
    "overallScore": 6,
    "maxScore": 10
  }
}
```

**IMPORTANT:** The `example` field provides a short illustration, NOT a rewrite. Students must apply the principle themselves.

---

### Get Word Alternatives

```
POST /api/feedback/alternatives
```

Suggest alternative words for vocabulary improvement.

**Request:**
```json
{
  "word": "good",
  "sentence": "The results were good.",
  "context": "academic"
}
```

**Validation:**
- `word`: Required, 1-50 characters
- `sentence`: Required, 1-300 characters
- `context`: One of `academic`, `casual`, `professional`

**Response:**
```json
{
  "success": true,
  "data": {
    "original": "good",
    "alternatives": [
      {
        "word": "favorable",
        "definition": "Expressing approval or support",
        "usage": "More formal, suitable for academic writing"
      },
      {
        "word": "positive",
        "definition": "Indicating success or affirmation",
        "usage": "Neutral, works in most contexts"
      },
      {
        "word": "satisfactory",
        "definition": "Meeting expectations or requirements",
        "usage": "Formal, implies meeting a standard"
      }
    ],
    "note": "Choose the word that best fits your intended meaning."
  }
}
```

**Limit:** Maximum 5 alternatives returned.

---

### Compare Sentences

```
POST /api/feedback/compare
```

Compare semantic similarity between original and revised sentences.

**Request:**
```json
{
  "original": "The experiment showed results.",
  "revised": "The experiment demonstrated significant findings."
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "similarity": 0.78,
    "interpretation": "Your revision maintains the core meaning while adding specificity.",
    "improvements": [
      "Added descriptive adjective 'significant'",
      "Used stronger verb 'demonstrated'"
    ]
  }
}
```

---

### Batch Analysis

```
POST /api/analyze/batch
```

Analyze multiple sentences in one request. Limited to prevent abuse.

**Request:**
```json
{
  "sentences": [
    "First sentence to analyze.",
    "Second sentence to analyze.",
    "Third sentence to analyze."
  ]
}
```

**Validation:**
- `sentences`: Required, array of 1-10 strings
- Each sentence: 1-500 characters

**Response:**
```json
{
  "success": true,
  "data": {
    "results": [
      { "sentence": "First...", "issues": [...], "score": 8 },
      { "sentence": "Second...", "issues": [...], "score": 6 },
      { "sentence": "Third...", "issues": [...], "score": 9 }
    ],
    "summary": {
      "averageScore": 7.7,
      "commonIssues": ["passive_voice"]
    }
  }
}
```

---

## Rate Limiting

| Endpoint | Limit | Window |
|----------|-------|--------|
| `/api/health` | 1000 | 1 min |
| `/api/analyze` | 30 | 1 min |
| `/api/feedback/*` | 60 | 1 min |
| `/api/analyze/batch` | 10 | 1 min |

Implemented via `@fastify/rate-limit`:

```typescript
// packages/backend/src/middleware/rateLimiter.ts
import { FastifyInstance } from 'fastify';

export const rateLimitConfig = {
  global: false,
  max: 100,
  timeWindow: '1 minute',
  keyGenerator: (req) => req.ip,
  errorResponseBuilder: () => ({
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests. Please wait before trying again.',
      retryAfter: 60,
    },
  }),
};

export const endpointLimits = {
  analyze: { max: 30, timeWindow: '1 minute' },
  feedback: { max: 60, timeWindow: '1 minute' },
  batch: { max: 10, timeWindow: '1 minute' },
};
```

---

## Error Responses

All errors follow a consistent format:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Text exceeds maximum length of 5000 characters",
    "field": "text",
    "details": {
      "maxLength": 5000,
      "actualLength": 7234
    }
  }
}
```

### Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `VALIDATION_ERROR` | 400 | Invalid input |
| `TEXT_TOO_LONG` | 400 | Text exceeds limit |
| `TEXT_TOO_SHORT` | 400 | Text below minimum |
| `RATE_LIMIT_EXCEEDED` | 429 | Too many requests |
| `MODEL_NOT_READY` | 503 | Models still loading |
| `PROCESSING_ERROR` | 500 | Internal error |

---

## Request Validation Schema

```typescript
// packages/backend/src/types/api.ts
import { z } from 'zod';

export const AnalyzeRequestSchema = z.object({
  text: z.string().min(1).max(5000),
  options: z.object({
    includeReadability: z.boolean().default(true),
    includeTone: z.boolean().default(true),
    includeStructure: z.boolean().default(true),
  }).optional(),
});

export const SentenceFeedbackSchema = z.object({
  sentence: z.string().min(1).max(500),
  context: z.string().max(200).optional(),
  feedbackType: z.enum(['clarity', 'tone', 'grammar', 'structure']),
});

export const AlternativesRequestSchema = z.object({
  word: z.string().min(1).max(50),
  sentence: z.string().min(1).max(300),
  context: z.enum(['academic', 'casual', 'professional']),
});

export const CompareRequestSchema = z.object({
  original: z.string().min(1).max(500),
  revised: z.string().min(1).max(500),
});

export const BatchAnalyzeSchema = z.object({
  sentences: z.array(z.string().min(1).max(500)).min(1).max(10),
});
```

---

## Safety Controls

### Input Sanitization

```typescript
// packages/backend/src/middleware/sanitizer.ts
import DOMPurify from 'isomorphic-dompurify';

export function sanitizeInput(text: string): string {
  // Remove HTML/script tags
  let clean = DOMPurify.sanitize(text, { ALLOWED_TAGS: [] });
  
  // Normalize whitespace
  clean = clean.replace(/\s+/g, ' ').trim();
  
  // Remove control characters
  clean = clean.replace(/[\x00-\x1F\x7F]/g, '');
  
  return clean;
}
```

### Output Filtering

```typescript
// packages/backend/src/utils/outputFilter.ts

const BLOCKED_PATTERNS = [
  /write\s+(an?\s+)?(essay|paper|article)/i,
  /complete\s+(the|this|my)\s+(assignment|homework)/i,
  /generate\s+\d+\s+words/i,
];

export function isProhibitedRequest(text: string): boolean {
  return BLOCKED_PATTERNS.some(pattern => pattern.test(text));
}

export function filterGeneratedOutput(output: string): string {
  // Truncate to max allowed length
  const MAX_OUTPUT_CHARS = 200;
  if (output.length > MAX_OUTPUT_CHARS) {
    output = output.slice(0, MAX_OUTPUT_CHARS) + '...';
  }
  return output;
}
```
