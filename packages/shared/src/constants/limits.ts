/**
 * Token and request limits for academic integrity
 */
export const TOKEN_LIMITS = {
  // Input limits
  INPUT_MAX_CHARS: 5000,
  SENTENCE_MAX_CHARS: 500,
  BATCH_MAX_SENTENCES: 10,
  CONTEXT_MAX_CHARS: 200,
  WORD_MAX_CHARS: 50,

  // Output limits (CRITICAL for academic integrity)
  OUTPUT_MAX_TOKENS: 50,
  OUTPUT_MAX_CHARS: 200,
  EXAMPLE_MAX_WORDS: 15,
  ALTERNATIVES_MAX: 5,

  // Rate limits
  REQUESTS_PER_MINUTE: 30,
  BATCH_REQUESTS_PER_MINUTE: 10,
} as const;

/**
 * Generation configuration for T5 model
 */
export const GENERATION_CONFIG = {
  max_new_tokens: 50,
  min_length: 5,
  do_sample: false,
  num_beams: 2,
  early_stopping: true,
  no_repeat_ngram_size: 2,
} as const;

/**
 * Readability thresholds
 */
export const READABILITY_THRESHOLDS = {
  LONG_SENTENCE_WORDS: 25,
  COMPLEX_SYLLABLES: 3,
  HIGH_PASSIVE_RATIO: 0.3,
} as const;
