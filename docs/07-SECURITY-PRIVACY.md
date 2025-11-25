# Security & Privacy

VectorWrite's core value proposition is **complete privacy**. No data leaves the device.

---

## Privacy Architecture

### Data Flow

```
┌─────────────────────────────────────────────────────────────┐
│                      User's Device                          │
│  ┌──────────┐    ┌──────────┐    ┌──────────────────────┐  │
│  │   UI     │◄──►│  Tauri   │◄──►│   Node Backend       │  │
│  │ (WebView)│    │  (Rust)  │    │   (Transformers.js)  │  │
│  └──────────┘    └──────────┘    └──────────────────────┘  │
│                                            │                │
│                                   ┌────────▼────────┐       │
│                                   │  Local Models   │       │
│                                   │  (ONNX files)   │       │
│                                   └─────────────────┘       │
└─────────────────────────────────────────────────────────────┘
                           │
                           ▼
                    ❌ NO NETWORK
                    (after initial model download)
```

### No Telemetry

```typescript
// packages/backend/src/config/privacy.ts

export const PRIVACY_CONFIG = {
  // No analytics
  telemetryEnabled: false,
  
  // No crash reporting to external services
  crashReportingEnabled: false,
  
  // No usage tracking
  usageTrackingEnabled: false,
  
  // Models are cached locally
  modelCacheLocal: true,
  
  // No cloud sync
  cloudSyncEnabled: false,
};
```

### Offline-First

```typescript
// packages/backend/src/config/network.ts
import { env } from '@xenova/transformers';

export function configureOfflineMode(): void {
  // After initial model download, block all network requests
  env.allowRemoteModels = false;
  
  // Use only local model cache
  env.localModelPath = './models';
}

// Verify no network calls are made
export function assertOffline(): void {
  const originalFetch = global.fetch;
  global.fetch = async (url: RequestInfo | URL, init?: RequestInit) => {
    const urlString = url.toString();
    
    // Allow localhost only
    if (!urlString.startsWith('http://localhost') && 
        !urlString.startsWith('http://127.0.0.1')) {
      throw new Error(`Network request blocked: ${urlString}`);
    }
    
    return originalFetch(url, init);
  };
}
```

---

## Data Storage

### What's Stored

| Data | Location | Encrypted | User-Deletable |
|------|----------|-----------|----------------|
| ML Models | `./models/` | No (public models) | Yes |
| User Settings | `./config/settings.json` | No | Yes |
| Session Cache | Memory only | N/A | Auto-cleared |
| User Text | **Never stored** | N/A | N/A |

### No Text Persistence

```typescript
// packages/backend/src/middleware/noStorage.ts

// Text is NEVER written to disk
export function ensureNoTextStorage(text: string): void {
  // This is a design principle, not just code
  // The backend processes text in memory only
  // No logging of user content
  // No caching of user text to disk
}

// Logging sanitization
export function sanitizeLogEntry(entry: any): any {
  const sanitized = { ...entry };
  
  // Remove any text content from logs
  delete sanitized.text;
  delete sanitized.sentence;
  delete sanitized.content;
  delete sanitized.input;
  delete sanitized.output;
  
  // Keep only metadata
  return {
    ...sanitized,
    textLength: entry.text?.length,
    timestamp: new Date().toISOString(),
  };
}
```

---

## Input Security

### Sanitization

```typescript
// packages/backend/src/middleware/sanitizer.ts
import createDOMPurify from 'dompurify';
import { JSDOM } from 'jsdom';

const window = new JSDOM('').window;
const DOMPurify = createDOMPurify(window as any);

export function sanitizeInput(text: string): string {
  // Remove HTML/script tags
  let clean = DOMPurify.sanitize(text, { 
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
  });
  
  // Remove control characters (except newlines/tabs)
  clean = clean.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
  
  // Normalize unicode
  clean = clean.normalize('NFC');
  
  // Limit length
  if (clean.length > 5000) {
    clean = clean.slice(0, 5000);
  }
  
  return clean;
}

export function validateInput(text: string): { valid: boolean; reason?: string } {
  if (!text || typeof text !== 'string') {
    return { valid: false, reason: 'Input must be a string' };
  }
  
  if (text.length === 0) {
    return { valid: false, reason: 'Input cannot be empty' };
  }
  
  if (text.length > 5000) {
    return { valid: false, reason: 'Input exceeds maximum length' };
  }
  
  // Check for binary content
  if (/[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(text)) {
    return { valid: false, reason: 'Input contains invalid characters' };
  }
  
  return { valid: true };
}
```

### Rate Limiting (DoS Prevention)

```typescript
// packages/backend/src/middleware/rateLimiter.ts
import rateLimit from '@fastify/rate-limit';
import { FastifyInstance } from 'fastify';

export async function configureRateLimiting(app: FastifyInstance): Promise<void> {
  await app.register(rateLimit, {
    global: true,
    max: 100,
    timeWindow: '1 minute',
    
    // Custom key generator (all local, so IP-based is fine)
    keyGenerator: (request) => {
      return request.ip || 'local';
    },
    
    // Custom error response
    errorResponseBuilder: (request, context) => ({
      success: false,
      error: {
        code: 'RATE_LIMIT_EXCEEDED',
        message: 'Too many requests. Please slow down.',
        retryAfter: Math.ceil(context.ttl / 1000),
      },
    }),
  });
}
```

---

## Tauri Security

### Capability Restrictions

```json
// packages/desktop/src-tauri/capabilities/default.json
{
  "identifier": "default",
  "description": "Default capabilities for VectorWrite",
  "windows": ["main"],
  "permissions": [
    "core:default",
    "core:window:allow-close",
    "core:window:allow-minimize",
    "core:window:allow-maximize",
    "shell:allow-open"
  ],
  "remote": {
    "urls": []
  }
}
```

### CSP Configuration

```json
// packages/desktop/src-tauri/tauri.conf.json
{
  "security": {
    "csp": {
      "default-src": "'self'",
      "script-src": "'self'",
      "style-src": "'self' 'unsafe-inline'",
      "img-src": "'self' data:",
      "connect-src": "'self' http://localhost:3847",
      "font-src": "'self'"
    },
    "dangerousDisableAssetCspModification": false
  }
}
```

### IPC Security

```rust
// packages/desktop/src-tauri/src/commands.rs
use tauri::command;

#[command]
pub async fn analyze_text(text: String) -> Result<AnalysisResult, String> {
    // Validate input length
    if text.len() > 5000 {
        return Err("Text too long".to_string());
    }
    
    // Sanitize before processing
    let clean_text = sanitize_input(&text);
    
    // Call backend
    let result = call_backend("/api/analyze", &clean_text).await?;
    
    Ok(result)
}

fn sanitize_input(text: &str) -> String {
    // Remove control characters
    text.chars()
        .filter(|c| !c.is_control() || *c == '\n' || *c == '\t')
        .collect()
}
```

---

## Model Security

### Model Integrity

```typescript
// scripts/verify-models.ts
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

const EXPECTED_HASHES: Record<string, string> = {
  'Xenova/distilbert-base-uncased-finetuned-sst-2-english/onnx/model_quantized.onnx': 
    'sha256:abc123...',
  'Xenova/t5-small/onnx/encoder_model_quantized.onnx': 
    'sha256:def456...',
  // ... other model files
};

export async function verifyModelIntegrity(): Promise<boolean> {
  const modelsDir = path.join(process.cwd(), 'models');
  
  for (const [relativePath, expectedHash] of Object.entries(EXPECTED_HASHES)) {
    const fullPath = path.join(modelsDir, relativePath);
    
    if (!fs.existsSync(fullPath)) {
      console.error(`Missing model file: ${relativePath}`);
      return false;
    }
    
    const fileBuffer = fs.readFileSync(fullPath);
    const actualHash = 'sha256:' + crypto
      .createHash('sha256')
      .update(fileBuffer)
      .digest('hex');
    
    if (actualHash !== expectedHash) {
      console.error(`Hash mismatch for ${relativePath}`);
      console.error(`Expected: ${expectedHash}`);
      console.error(`Actual: ${actualHash}`);
      return false;
    }
  }
  
  console.log('All model files verified successfully');
  return true;
}
```

---

## Privacy Policy Summary

```markdown
# VectorWrite Privacy Policy

## What We Collect
Nothing. VectorWrite runs entirely on your device.

## What We Store
- AI models (downloaded once, stored locally)
- Your preferences (stored locally)
- Your text is NEVER stored, logged, or transmitted

## Network Usage
- Initial model download only (one-time, ~330MB)
- No ongoing network connections
- No analytics, telemetry, or tracking

## Third Parties
- No data is shared with any third party
- No cloud services are used
- No accounts required

## Your Rights
- All data stays on your device
- Delete the app to remove all data
- No data to request or delete from servers (there are none)
```

---

## Security Checklist

- [ ] All network requests blocked after model download
- [ ] No user text logged or stored
- [ ] Input sanitization on all endpoints
- [ ] Rate limiting configured
- [ ] CSP headers set correctly
- [ ] Tauri capabilities minimized
- [ ] Model integrity verification
- [ ] No telemetry or analytics
- [ ] No external dependencies that phone home
