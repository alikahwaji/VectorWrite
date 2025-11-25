import { pipeline } from '@xenova/transformers';
import path from 'path';
import fs from 'fs';

const MODELS_DIR = path.join(process.cwd(), 'packages', 'backend', 'models');

const MODELS = [
  {
    task: 'text-classification',
    model: 'Xenova/distilbert-base-uncased-finetuned-sst-2-english',
  },
  { task: 'text2text-generation', model: 'Xenova/t5-small' },
  { task: 'feature-extraction', model: 'Xenova/all-MiniLM-L6-v2' },
] as const;

async function downloadModels() {
  // Ensure models directory exists
  if (!fs.existsSync(MODELS_DIR)) {
    fs.mkdirSync(MODELS_DIR, { recursive: true });
  }

  console.log('Downloading models for offline use...\n');
  console.log(`Cache directory: ${MODELS_DIR}\n`);

  for (const { task, model } of MODELS) {
    console.log(`Downloading ${model}...`);
    const start = Date.now();

    try {
      await pipeline(task, model, { cache_dir: MODELS_DIR });
      console.log(`  ✓ Downloaded in ${Date.now() - start}ms\n`);
    } catch (error) {
      console.error(`  ✗ Failed to download ${model}:`, error);
      process.exit(1);
    }
  }

  console.log('All models downloaded successfully!');
  console.log('VectorWrite can now run fully offline.');
}

downloadModels().catch((error) => {
  console.error('Download failed:', error);
  process.exit(1);
});
