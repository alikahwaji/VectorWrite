import { env } from '@xenova/transformers';
import path from 'path';
import fs from 'fs';

const MODELS_DIR = path.join(process.cwd(), 'models');

/**
 * Configure Transformers.js model cache
 */
export function configureModelCache(): void {
  // Ensure models directory exists
  if (!fs.existsSync(MODELS_DIR)) {
    fs.mkdirSync(MODELS_DIR, { recursive: true });
  }

  // Set cache directory
  env.cacheDir = MODELS_DIR;

  // Use local files if available (offline mode)
  env.localModelPath = MODELS_DIR;

  // Use WASM backend
  env.backends.onnx.wasm.numThreads = 4;
}

/**
 * Check if models are downloaded for offline use
 */
export function checkOfflineReady(): { ready: boolean; missing: string[] } {
  const requiredModels = [
    'Xenova/distilbert-base-uncased-finetuned-sst-2-english',
    'Xenova/t5-small',
    'Xenova/all-MiniLM-L6-v2',
  ];

  const missing: string[] = [];

  for (const model of requiredModels) {
    const modelPath = path.join(MODELS_DIR, model);
    if (!fs.existsSync(modelPath)) {
      missing.push(model);
    }
  }

  return { ready: missing.length === 0, missing };
}

/**
 * Enable strict offline mode (no network requests)
 */
export function enableStrictOffline(): void {
  env.allowRemoteModels = false;
}
