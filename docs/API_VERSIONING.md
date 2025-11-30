# API Versioning Guide

## Overview

VectorWrite API now supports versioning to enable smooth migrations and backward compatibility. All new features and breaking changes will be introduced in new API versions while maintaining support for previous versions.

## Current Version: v1

### Base URLs

- **Versioned endpoint** (recommended): `/api/v1/`
- **Legacy endpoint** (deprecated): `/api/`

### Version Information

Get current API version and supported versions:

```bash
GET /api/version
```

Response:
```json
{
  "version": "v1",
  "supportedVersions": ["v1"],
  "deprecatedVersions": []
}
```

## Available Endpoints

### v1 Endpoints

All endpoints are available under both `/api/v1/` and `/api/` (legacy):

#### Analysis
- `POST /api/v1/analyse` - Analyze text for readability, tone, clarity

#### Rewriting & Feedback
- `POST /api/v1/rewriteSentence` - Rewrite a sentence with focus
- `POST /api/v1/feedback/sentence` - Get feedback about a sentence
- `POST /api/v1/feedback/compare` - Compare two sentences for similarity

#### Embeddings
- `POST /api/v1/embedding` - Generate embedding for text
- `POST /api/v1/embedding/batch` - Generate embeddings for multiple texts

#### Health & Status
- `GET /api/v1/health` - Health check endpoint

## Migration Guide

### For Existing Clients

**Option 1: No changes required** (using legacy endpoints)
```typescript
// This continues to work
const response = await fetch('http://localhost:3847/api/analyse', {
  method: 'POST',
  body: JSON.stringify({ text: 'Sample text' })
});
```

**Option 2: Migrate to versioned endpoints** (recommended)
```typescript
// Update to use versioned endpoint
const response = await fetch('http://localhost:3847/api/v1/analyse', {
  method: 'POST',
  body: JSON.stringify({ text: 'Sample text' })
});
```

### For UI Package

Update the base URL in your API client:

```typescript
// Before
const BASE_URL = 'http://localhost:3847/api';

// After (recommended)
const BASE_URL = 'http://localhost:3847/api/v1';
```

## Version Policy

### Supported Versions

- **v1**: Current version (fully supported)
- **Legacy (`/api`)**: Backward compatibility layer (maps to v1)

### Deprecation Policy

When a new major version is released:

1. **Announcement**: 3 months advance notice
2. **Deprecation**: Previous version marked as deprecated
3. **Support window**: 6 months of continued support
4. **End of life**: Version removed after support window

### Breaking Changes

Breaking changes will only be introduced in new major versions. Examples of breaking changes:

- Removing or renaming endpoints
- Changing request/response schemas
- Modifying authentication requirements
- Changing error response formats

### Non-Breaking Changes

These can be introduced within the current version:

- Adding new endpoints
- Adding optional request parameters
- Adding new response fields
- Performance improvements
- Bug fixes

## Version Headers (Future)

In future releases, we may support version selection via headers:

```http
Accept: application/vnd.vectorwrite.v1+json
```

## Error Handling

API version errors return a 404 with details:

```json
{
  "success": false,
  "error": {
    "code": "UNSUPPORTED_VERSION",
    "message": "API version v2 is not supported. Supported versions: v1",
    "supportedVersions": ["v1"]
  }
}
```

## Best Practices

1. **Always use versioned endpoints** in new code
2. **Check `/api/version` endpoint** before making requests
3. **Handle version deprecation warnings** in response headers
4. **Test against new versions** before they become default
5. **Subscribe to release notes** for version announcements

## Changelog

### v1 (Current)
- Initial API version
- Text analysis endpoints
- Sentence rewriting with academic integrity guardrails
- Semantic similarity and embeddings
- Health monitoring

## Future Versions

### Planned for v2 (TBD)
- Enhanced style analysis
- Batch processing optimizations
- Streaming analysis support
- Additional ML models

---

**Note**: The legacy `/api` endpoints are currently maintained for backward compatibility but are not recommended for new integrations. All new development should use versioned endpoints (`/api/v1`).
