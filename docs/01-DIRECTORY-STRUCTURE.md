# VectorWrite Directory Structure

```
VectorWrite/
├── docs/                           # Documentation
│   ├── 01-DIRECTORY-STRUCTURE.md
│   ├── 02-BACKEND-DESIGN.md
│   ├── 03-API-DESIGN.md
│   ├── 04-MODEL-STRATEGY.md
│   ├── 05-ACADEMIC-INTEGRITY.md
│   ├── 06-UX-PRINCIPLES.md
│   ├── 07-SECURITY-PRIVACY.md
│   └── 08-BUILD-DEPLOYMENT.md
│
├── packages/                       # Monorepo packages
│   ├── backend/                    # Node.js backend with Transformers.js
│   │   ├── src/
│   │   │   ├── index.ts           # Entry point
│   │   │   ├── server.ts          # Express/Fastify server
│   │   │   ├── config/
│   │   │   │   ├── index.ts       # Configuration loader
│   │   │   │   ├── models.ts      # Model configurations
│   │   │   │   └── limits.ts      # Rate limits, token limits
│   │   │   ├── pipelines/
│   │   │   │   ├── index.ts       # Pipeline manager
│   │   │   │   ├── classifier.ts  # text-classification pipeline
│   │   │   │   ├── generator.ts   # text2text-generation (T5-small)
│   │   │   │   ├── embedder.ts    # feature-extraction pipeline
│   │   │   │   └── cache.ts       # Model caching utilities
│   │   │   ├── analyzers/
│   │   │   │   ├── index.ts       # Analyzer orchestrator
│   │   │   │   ├── readability.ts # Rule-based readability checks
│   │   │   │   ├── grammar.ts     # Grammar pattern detection
│   │   │   │   ├── tone.ts        # Tone analysis
│   │   │   │   └── structure.ts   # Sentence structure analysis
│   │   │   ├── routes/
│   │   │   │   ├── index.ts       # Route aggregator
│   │   │   │   ├── analyze.ts     # /api/analyze endpoints
│   │   │   │   ├── feedback.ts    # /api/feedback endpoints
│   │   │   │   ├── health.ts      # /api/health endpoint
│   │   │   │   └── models.ts      # /api/models endpoint
│   │   │   ├── middleware/
│   │   │   │   ├── rateLimiter.ts # Rate limiting
│   │   │   │   ├── validator.ts   # Input validation
│   │   │   │   ├── sanitizer.ts   # Input sanitization
│   │   │   │   └── errorHandler.ts# Global error handler
│   │   │   ├── services/
│   │   │   │   ├── feedbackService.ts  # Feedback generation logic
│   │   │   │   ├── analysisService.ts  # Text analysis orchestration
│   │   │   │   └── modelService.ts     # Model lifecycle management
│   │   │   ├── utils/
│   │   │   │   ├── tokenizer.ts   # Token counting utilities
│   │   │   │   ├── textUtils.ts   # Text processing helpers
│   │   │   │   ├── logger.ts      # Logging utility
│   │   │   │   └── metrics.ts     # Performance metrics
│   │   │   └── types/
│   │   │       ├── index.ts       # Type exports
│   │   │       ├── analysis.ts    # Analysis types
│   │   │       ├── feedback.ts    # Feedback types
│   │   │       └── api.ts         # API request/response types
│   │   ├── models/                # Downloaded model cache
│   │   │   └── .gitkeep
│   │   ├── tests/
│   │   │   ├── unit/
│   │   │   ├── integration/
│   │   │   └── fixtures/
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   └── vitest.config.ts
│   │
│   ├── desktop/                   # Tauri desktop app
│   │   ├── src/                   # Rust backend for Tauri
│   │   │   ├── main.rs
│   │   │   ├── commands.rs        # Tauri commands
│   │   │   └── lib.rs
│   │   ├── src-tauri/
│   │   │   ├── tauri.conf.json
│   │   │   ├── Cargo.toml
│   │   │   └── icons/
│   │   ├── package.json
│   │   └── tauri.conf.json
│   │
│   ├── ui/                        # Frontend (React/Solid)
│   │   ├── src/
│   │   │   ├── main.tsx           # Entry point
│   │   │   ├── App.tsx            # Root component
│   │   │   ├── components/
│   │   │   │   ├── Editor/
│   │   │   │   │   ├── Editor.tsx
│   │   │   │   │   ├── EditorToolbar.tsx
│   │   │   │   │   └── SentenceHighlight.tsx
│   │   │   │   ├── Feedback/
│   │   │   │   │   ├── FeedbackPanel.tsx
│   │   │   │   │   ├── FeedbackCard.tsx
│   │   │   │   │   ├── SuggestionChip.tsx
│   │   │   │   │   └── ExplanationTooltip.tsx
│   │   │   │   ├── Analysis/
│   │   │   │   │   ├── ReadabilityScore.tsx
│   │   │   │   │   ├── ToneIndicator.tsx
│   │   │   │   │   └── StructureMap.tsx
│   │   │   │   ├── Layout/
│   │   │   │   │   ├── Header.tsx
│   │   │   │   │   ├── Sidebar.tsx
│   │   │   │   │   └── StatusBar.tsx
│   │   │   │   └── common/
│   │   │   │       ├── Button.tsx
│   │   │   │       ├── Card.tsx
│   │   │   │       ├── Spinner.tsx
│   │   │   │       └── Toast.tsx
│   │   │   ├── hooks/
│   │   │   │   ├── useAnalysis.ts
│   │   │   │   ├── useFeedback.ts
│   │   │   │   ├── useDebounce.ts
│   │   │   │   └── useLocalStorage.ts
│   │   │   ├── services/
│   │   │   │   ├── api.ts         # Backend API client
│   │   │   │   └── storage.ts     # Local storage service
│   │   │   ├── stores/
│   │   │   │   ├── editorStore.ts
│   │   │   │   └── settingsStore.ts
│   │   │   ├── styles/
│   │   │   │   ├── globals.css
│   │   │   │   └── themes/
│   │   │   └── types/
│   │   │       └── index.ts
│   │   ├── public/
│   │   ├── package.json
│   │   ├── tsconfig.json
│   │   ├── vite.config.ts
│   │   └── tailwind.config.js
│   │
│   └── shared/                    # Shared types and utilities
│       ├── src/
│       │   ├── types/
│       │   │   ├── analysis.ts
│       │   │   ├── feedback.ts
│       │   │   └── api.ts
│       │   ├── constants/
│       │   │   ├── limits.ts
│       │   │   └── messages.ts
│       │   └── utils/
│       │       └── validation.ts
│       ├── package.json
│       └── tsconfig.json
│
├── scripts/                       # Build and utility scripts
│   ├── download-models.ts         # Pre-download models
│   ├── build.ts                   # Build orchestration
│   ├── package.ts                 # Packaging script
│   └── release.ts                 # Release automation
│
├── .github/
│   └── workflows/
│       ├── ci.yml                 # CI pipeline
│       ├── release.yml            # Release pipeline
│       └── security.yml           # Security scanning
│
├── package.json                   # Root package.json (pnpm workspaces)
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── .eslintrc.js
├── .prettierrc
├── .gitignore
├── LICENSE
└── README.md
```

## Key Design Decisions

1. **Monorepo with pnpm workspaces** - Shared types, easier versioning
2. **Tauri over Electron** - Smaller bundle (~10MB vs ~150MB), better performance, Rust security
3. **Separate backend package** - Can run standalone or embedded in Tauri
4. **Shared package** - Types and constants shared between frontend and backend
