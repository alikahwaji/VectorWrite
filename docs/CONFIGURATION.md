# Configuration Guide

## Overview

VectorWrite uses a centralized configuration system that allows you to customize server behavior, caching, queuing, rate limiting, and more through environment variables.

All configuration is managed in `packages/backend/src/config/index.ts` and can be overridden using environment variables.

## Configuration Files

### Environment Files

- **`.env`** (gitignored): Your local environment configuration
- **`.env.example`**: Template with all available options and defaults
- **`packages/backend/src/config/index.ts`**: Configuration loader with validation

### Creating Your Configuration

```bash
# Copy example file
cp packages/backend/.env.example packages/backend/.env

# Edit with your preferred values
nano packages/backend/.env
```

## Configuration Options

### Server Configuration

Controls Fastify server behavior:

```bash
PORT=3847                    # Port to bind (default: 3847)
HOST=127.0.0.1              # Host to bind (default: 127.0.0.1)
NODE_ENV=development        # Environment (development|production|test)
REQUEST_TIMEOUT=60000       # Request timeout in ms (default: 60s)
CONNECTION_TIMEOUT=0        # Connection timeout in ms (default: 0 = no timeout)
BODY_LIMIT=1048576          # Max request body size in bytes (default: 1MB)
TRUST_PROXY=false           # Trust proxy headers (default: false)
```

### Cache Configuration

Controls LRU cache sizes and TTL:

```bash
CACHE_EMBEDDINGS_SIZE=500           # Max items (default: 500)
CACHE_EMBEDDINGS_TTL=1800000        # TTL in ms (default: 30 min)
CACHE_READABILITY_SIZE=200          # Max items (default: 200)
CACHE_READABILITY_TTL=900000        # TTL in ms (default: 15 min)
CACHE_CLASSIFICATION_SIZE=200       # Max items (default: 200)
CACHE_CLASSIFICATION_TTL=1200000    # TTL in ms (default: 20 min)
```

### Queue Configuration

Controls concurrency limits for CPU-intensive ML operations:

```bash
QUEUE_ML_CONCURRENT=1        # Max concurrent ML tasks (default: 1)
QUEUE_ML_TIMEOUT=30000       # Timeout in ms (default: 30s)
QUEUE_ANALYSIS_CONCURRENT=2  # Max concurrent analysis tasks (default: 2)
QUEUE_ANALYSIS_TIMEOUT=15000 # Timeout in ms (default: 15s)
QUEUE_QUICK_CONCURRENT=3     # Max concurrent quick tasks (default: 3)
QUEUE_QUICK_TIMEOUT=5000     # Timeout in ms (default: 5s)
```

### Rate Limiting

```bash
RATE_LIMIT_MAX=100                  # Max requests per window (default: 100)
RATE_LIMIT_WINDOW="1 minute"        # Time window (default: "1 minute")
```

### CORS Configuration

```bash
CORS_ORIGINS=http://localhost:5173,tauri://localhost
CORS_CREDENTIALS=false
```

### Logging Configuration

```bash
LOG_LEVEL=debug      # Log level: trace, debug, info, warn, error, fatal
LOG_PRETTY=true      # Pretty print logs (default: true in dev)
```

## Environment-Specific Configurations

### Development

```bash
NODE_ENV=development
LOG_LEVEL=debug
LOG_PRETTY=true
RATE_LIMIT_MAX=1000
```

### Production

```bash
NODE_ENV=production
LOG_LEVEL=info
LOG_PRETTY=false
RATE_LIMIT_MAX=100
TRUST_PROXY=true
```

## Accessing Configuration in Code

```typescript
import { config } from './config/index.js';

console.log(config.server.port);                   // 3847
console.log(config.cache.embeddings.maxSize);      // 500
console.log(config.queue.ml.maxConcurrent);        // 1
```

## Best Practices

1. **Use Environment Variables for Secrets** - Never commit secrets
2. **Document Custom Configurations** - Explain why defaults were changed
3. **Test Configuration Changes** - Verify in logs after restart
4. **Use Different Configs per Environment** - Separate dev/prod configs
5. **Monitor Cache Performance** - Check hit rates in health endpoint

## Troubleshooting

### Configuration Not Loading

- Check `.env` file location (`packages/backend/`)
- Restart server after changes
- Verify variable names match exactly

### Performance Issues

```bash
# Reduce cache sizes
CACHE_EMBEDDINGS_SIZE=200

# Reduce queue concurrency
QUEUE_ML_CONCURRENT=1
```

### Rate Limit Too Strict

```bash
RATE_LIMIT_MAX=200
RATE_LIMIT_WINDOW="2 minutes"
```

---

**Note**: Always restart the server after changing environment variables. Configuration is loaded once at startup.
