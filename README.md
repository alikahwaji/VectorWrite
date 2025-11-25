# VectorWrite

VectorWrite is a local AI writing companion that helps students improve clarity, tone and structure without sending their work to the cloud. It offers focused, sentence-level feedback and short examples, supporting learning while protecting academic integrity and keeping the writing process in the student's hands.

## Features

- **100% Offline** - All AI models run locally via Transformers.js
- **Privacy-First** - No data ever leaves your device
- **Academic Integrity** - Explains concepts, never writes for you
- **Sentence-Level Feedback** - Focused, actionable suggestions
- **Readability Analysis** - Flesch-Kincaid, Gunning Fog, and more
- **Tone Detection** - Understand how your writing sounds
- **Cross-Platform** - Windows, macOS, and Linux via Tauri

## Quick Start

### Prerequisites

- Node.js 20+
- pnpm 8+
- Rust (for Tauri desktop builds)

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/VectorWrite.git
cd VectorWrite

# Install dependencies
pnpm install

# Download AI models (~330MB, one-time)
pnpm download-models

# Start development server
pnpm dev
```

### Build Desktop App

```bash
# Build for your platform
pnpm build:desktop

# Package for distribution
pnpm package
```

## Architecture

See the [docs/](./docs/) folder for complete architecture documentation:

1. [Directory Structure](./docs/01-DIRECTORY-STRUCTURE.md)
2. [Backend Design](./docs/02-BACKEND-DESIGN.md)
3. [API Design](./docs/03-API-DESIGN.md)
4. [Model Strategy](./docs/04-MODEL-STRATEGY.md)
5. [Academic Integrity](./docs/05-ACADEMIC-INTEGRITY.md)
6. [UX Principles](./docs/06-UX-PRINCIPLES.md)
7. [Security & Privacy](./docs/07-SECURITY-PRIVACY.md)
8. [Build & Deployment](./docs/08-BUILD-DEPLOYMENT.md)

## Tech Stack

| Component | Technology |
|-----------|------------|
| Desktop Shell | Tauri 2.0 |
| Frontend | React + Vite + TailwindCSS |
| Backend | Node.js + Fastify |
| AI/ML | Transformers.js (ONNX) |
| Models | DistilBERT, T5-small, MiniLM |

## API Endpoints

| Endpoint | Description |
|----------|-------------|
| `GET /api/health` | Health check |
| `POST /api/analyze` | Full text analysis |
| `POST /api/feedback/sentence` | Sentence-level feedback |
| `POST /api/feedback/compare` | Compare original vs revised |

## Academic Integrity

VectorWrite is designed to **support learning**, not replace it:

- Explains writing principles
- Provides short examples (≤15 words)
- Scores and metrics
- Never generates essays
- Never rewrites sentences
- Never completes assignments

## License

MIT
