# Build, Packaging, Updates & Deployment

## Build System

### Monorepo Setup

```yaml
# pnpm-workspace.yaml
packages:
  - 'packages/*'
  - 'scripts'
```

```json
// package.json (root)
{
  "name": "vectorwrite",
  "private": true,
  "scripts": {
    "dev": "pnpm --filter @vectorwrite/backend dev & pnpm --filter @vectorwrite/ui dev",
    "dev:backend": "pnpm --filter @vectorwrite/backend dev",
    "dev:ui": "pnpm --filter @vectorwrite/ui dev",
    "dev:desktop": "pnpm --filter @vectorwrite/desktop dev",
    "build": "pnpm run build:backend && pnpm run build:ui && pnpm run build:desktop",
    "build:backend": "pnpm --filter @vectorwrite/backend build",
    "build:ui": "pnpm --filter @vectorwrite/ui build",
    "build:desktop": "pnpm --filter @vectorwrite/desktop build",
    "package": "pnpm run build && pnpm --filter @vectorwrite/desktop package",
    "download-models": "tsx scripts/download-models.ts",
    "test": "pnpm -r test",
    "lint": "pnpm -r lint",
    "typecheck": "pnpm -r typecheck"
  },
  "devDependencies": {
    "@types/node": "^20.10.0",
    "tsx": "^4.6.0",
    "typescript": "^5.3.0"
  },
  "engines": {
    "node": ">=20.0.0",
    "pnpm": ">=8.0.0"
  }
}
```

### Backend Package

```json
// packages/backend/package.json
{
  "name": "@vectorwrite/backend",
  "version": "1.0.0",
  "type": "module",
  "main": "dist/index.js",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsup src/index.ts --format esm --dts",
    "start": "node dist/index.js",
    "test": "vitest",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "@xenova/transformers": "^2.17.0",
    "fastify": "^4.24.0",
    "@fastify/cors": "^8.4.0",
    "@fastify/rate-limit": "^9.0.0",
    "zod": "^3.22.0",
    "lru-cache": "^10.1.0",
    "pino": "^8.16.0",
    "isomorphic-dompurify": "^2.4.0"
  },
  "devDependencies": {
    "@types/node": "^20.10.0",
    "tsup": "^8.0.0",
    "vitest": "^1.0.0"
  }
}
```

### UI Package

```json
// packages/ui/package.json
{
  "name": "@vectorwrite/ui",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "vitest",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "@radix-ui/react-tooltip": "^1.0.7",
    "@radix-ui/react-dialog": "^1.0.5",
    "lucide-react": "^0.294.0",
    "zustand": "^4.4.0",
    "clsx": "^2.0.0",
    "tailwind-merge": "^2.1.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "@vitejs/plugin-react": "^4.2.0",
    "autoprefixer": "^10.4.16",
    "postcss": "^8.4.32",
    "tailwindcss": "^3.3.6",
    "vite": "^5.0.0"
  }
}
```

### Desktop Package (Tauri)

```json
// packages/desktop/package.json
{
  "name": "@vectorwrite/desktop",
  "version": "1.0.0",
  "scripts": {
    "dev": "tauri dev",
    "build": "tauri build",
    "package": "tauri build"
  },
  "dependencies": {
    "@tauri-apps/api": "^2.0.0"
  },
  "devDependencies": {
    "@tauri-apps/cli": "^2.0.0"
  }
}
```

---

## Tauri Configuration

```json
// packages/desktop/src-tauri/tauri.conf.json
{
  "$schema": "https://schema.tauri.app/config/2",
  "productName": "VectorWrite",
  "version": "1.0.0",
  "identifier": "com.vectorwrite.app",
  "build": {
    "beforeBuildCommand": "pnpm --filter @vectorwrite/ui build",
    "beforeDevCommand": "pnpm --filter @vectorwrite/ui dev",
    "frontendDist": "../ui/dist",
    "devUrl": "http://localhost:5173"
  },
  "app": {
    "windows": [
      {
        "title": "VectorWrite",
        "width": 1200,
        "height": 800,
        "minWidth": 800,
        "minHeight": 600,
        "resizable": true,
        "fullscreen": false
      }
    ],
    "security": {
      "csp": "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' http://localhost:3847"
    }
  },
  "bundle": {
    "active": true,
    "icon": [
      "icons/32x32.png",
      "icons/128x128.png",
      "icons/128x128@2x.png",
      "icons/icon.icns",
      "icons/icon.ico"
    ],
    "targets": ["msi", "dmg", "deb", "appimage"],
    "windows": {
      "wix": {
        "language": "en-US"
      }
    },
    "macOS": {
      "minimumSystemVersion": "10.15"
    },
    "linux": {
      "appimage": {
        "bundleMediaFramework": false
      }
    },
    "resources": [
      "../backend/dist/**/*",
      "../backend/models/**/*"
    ]
  }
}
```

---

## Versioning Strategy

### Semantic Versioning

```
MAJOR.MINOR.PATCH

1.0.0 - Initial release
1.1.0 - New feature (e.g., new feedback type)
1.1.1 - Bug fix
2.0.0 - Breaking change (e.g., new model format)
```

### Version Management

```typescript
// scripts/version.ts
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const PACKAGES = [
  'packages/backend/package.json',
  'packages/ui/package.json',
  'packages/desktop/package.json',
  'packages/desktop/src-tauri/tauri.conf.json',
];

export function bumpVersion(type: 'major' | 'minor' | 'patch'): void {
  const rootPkg = JSON.parse(fs.readFileSync('package.json', 'utf-8'));
  const [major, minor, patch] = rootPkg.version.split('.').map(Number);
  
  let newVersion: string;
  switch (type) {
    case 'major':
      newVersion = `${major + 1}.0.0`;
      break;
    case 'minor':
      newVersion = `${major}.${minor + 1}.0`;
      break;
    case 'patch':
      newVersion = `${major}.${minor}.${patch + 1}`;
      break;
  }
  
  // Update all package.json files
  for (const pkgPath of PACKAGES) {
    const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
    pkg.version = newVersion;
    fs.writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n');
  }
  
  console.log(`Version bumped to ${newVersion}`);
}
```

---

## Cross-Platform Packaging

### Build Matrix

| Platform | Format | Architecture | Notes |
|----------|--------|--------------|-------|
| Windows | MSI, NSIS | x64, arm64 | Requires Windows SDK |
| macOS | DMG, .app | x64, arm64 | Universal binary |
| Linux | AppImage, deb, rpm | x64, arm64 | AppImage for portability |

### GitHub Actions CI/CD

```yaml
# .github/workflows/release.yml
name: Release

on:
  push:
    tags:
      - 'v*'

jobs:
  build:
    strategy:
      fail-fast: false
      matrix:
        include:
          - platform: ubuntu-22.04
            target: x86_64-unknown-linux-gnu
          - platform: ubuntu-22.04
            target: aarch64-unknown-linux-gnu
          - platform: macos-latest
            target: x86_64-apple-darwin
          - platform: macos-latest
            target: aarch64-apple-darwin
          - platform: windows-latest
            target: x86_64-pc-windows-msvc

    runs-on: ${{ matrix.platform }}

    steps:
      - uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: '20'

      - name: Setup pnpm
        uses: pnpm/action-setup@v2
        with:
          version: 8

      - name: Install Rust
        uses: dtolnay/rust-action@stable
        with:
          targets: ${{ matrix.target }}

      - name: Install dependencies (Linux)
        if: matrix.platform == 'ubuntu-22.04'
        run: |
          sudo apt-get update
          sudo apt-get install -y libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev

      - name: Install dependencies
        run: pnpm install

      - name: Download models
        run: pnpm download-models

      - name: Build
        run: pnpm build

      - name: Package
        run: pnpm package
        env:
          TAURI_SIGNING_PRIVATE_KEY: ${{ secrets.TAURI_SIGNING_PRIVATE_KEY }}
          TAURI_SIGNING_PRIVATE_KEY_PASSWORD: ${{ secrets.TAURI_SIGNING_PRIVATE_KEY_PASSWORD }}

      - name: Upload artifacts
        uses: actions/upload-artifact@v4
        with:
          name: vectorwrite-${{ matrix.target }}
          path: |
            packages/desktop/src-tauri/target/release/bundle/**/*.dmg
            packages/desktop/src-tauri/target/release/bundle/**/*.msi
            packages/desktop/src-tauri/target/release/bundle/**/*.AppImage
            packages/desktop/src-tauri/target/release/bundle/**/*.deb

  release:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - name: Download all artifacts
        uses: actions/download-artifact@v4

      - name: Create Release
        uses: softprops/action-gh-release@v1
        with:
          files: |
            vectorwrite-*/**/*
          draft: true
          generate_release_notes: true
```

---

## Update Strategy

### Tauri Updater

```json
// packages/desktop/src-tauri/tauri.conf.json (updater section)
{
  "plugins": {
    "updater": {
      "active": true,
      "pubkey": "YOUR_PUBLIC_KEY_HERE",
      "endpoints": [
        "https://github.com/yourusername/vectorwrite/releases/latest/download/latest.json"
      ],
      "dialog": true,
      "windows": {
        "installMode": "passive"
      }
    }
  }
}
```

### Update Manifest

```json
// latest.json (hosted on GitHub Releases)
{
  "version": "1.1.0",
  "notes": "Bug fixes and performance improvements",
  "pub_date": "2024-01-15T00:00:00Z",
  "platforms": {
    "darwin-x86_64": {
      "signature": "...",
      "url": "https://github.com/.../VectorWrite_1.1.0_x64.dmg.tar.gz"
    },
    "darwin-aarch64": {
      "signature": "...",
      "url": "https://github.com/.../VectorWrite_1.1.0_aarch64.dmg.tar.gz"
    },
    "linux-x86_64": {
      "signature": "...",
      "url": "https://github.com/.../VectorWrite_1.1.0_amd64.AppImage.tar.gz"
    },
    "windows-x86_64": {
      "signature": "...",
      "url": "https://github.com/.../VectorWrite_1.1.0_x64-setup.nsis.zip"
    }
  }
}
```

### Update Check Logic

```typescript
// packages/ui/src/services/updater.ts
import { check } from '@tauri-apps/plugin-updater';
import { relaunch } from '@tauri-apps/plugin-process';

export async function checkForUpdates(): Promise<UpdateInfo | null> {
  try {
    const update = await check();
    
    if (update?.available) {
      return {
        version: update.version,
        notes: update.body,
        date: update.date,
      };
    }
    
    return null;
  } catch (error) {
    console.error('Update check failed:', error);
    return null;
  }
}

export async function installUpdate(): Promise<void> {
  const update = await check();
  
  if (update?.available) {
    await update.downloadAndInstall();
    await relaunch();
  }
}
```

---

## Development Workflow

```bash
# Initial setup
pnpm install
pnpm download-models

# Development
pnpm dev              # Run backend + UI
pnpm dev:desktop      # Run full desktop app

# Testing
pnpm test             # Run all tests
pnpm lint             # Lint all packages
pnpm typecheck        # Type check all packages

# Building
pnpm build            # Build all packages
pnpm package          # Create distributable

# Release
pnpm version:patch    # Bump patch version
git tag v1.0.1
git push --tags       # Triggers release workflow
```

---

## Bundle Size Optimization

### Model Quantization

Models are already quantized (ONNX quantized format). Total size: ~330MB

### Code Splitting

```typescript
// vite.config.ts
export default defineConfig({
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom'],
          'ui-vendor': ['@radix-ui/react-tooltip', '@radix-ui/react-dialog'],
        },
      },
    },
  },
});
```

### Final Bundle Sizes

| Component | Size |
|-----------|------|
| Tauri runtime | ~3MB |
| UI bundle | ~500KB |
| Backend bundle | ~2MB |
| Models | ~330MB |
| **Total installed** | **~340MB** |

Compare to Electron: Would be ~500MB+ with same functionality.
