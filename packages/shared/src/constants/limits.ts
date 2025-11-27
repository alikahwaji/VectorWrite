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
 * STRICT: Low temperature, short outputs for academic integrity
 */
export const GENERATION_CONFIG = {
  max_new_tokens: 40, // Strict limit: max 40 tokens for rewriting
  min_length: 3,
  temperature: 0.3, // Low temperature for focused, deterministic outputs
  do_sample: true, // Enable sampling to use temperature
  top_k: 20, // Limit vocabulary for more focused generation
  top_p: 0.85, // Nucleus sampling for quality
  num_beams: 2,
  early_stopping: true,
  no_repeat_ngram_size: 3,
  repetition_penalty: 1.2, // Discourage repetition
} as const;

/**
 * Readability thresholds
 */
export const READABILITY_THRESHOLDS = {
  LONG_SENTENCE_WORDS: 25,
  COMPLEX_SYLLABLES: 3,
  HIGH_PASSIVE_RATIO: 0.3,
} as const;

/**
 * Document chunking configuration
 * For processing long documents without overwhelming CPU
 */
export const CHUNKING_CONFIG = {
  MAX_CHUNK_CHARS: 1000, // Max characters per chunk
  CHUNK_OVERLAP: 100, // Overlap between chunks for context continuity
  MAX_CHUNKS_PER_REQUEST: 20, // Prevent processing extremely long documents
} as const;

/**
 * Academic integrity guardrails
 * Block prompts that attempt to generate long-form content or inject malicious instructions
 */
export const BLOCKED_PATTERNS = [
  // Essay/paper writing attempts
  /write\s+(an?|my|the)\s+(essay|paper|article|report)/i,
  /complete\s+(my|this|the)\s+(assignment|homework|essay)/i,
  /generate\s+(an?|my|the)\s+(full|complete|entire)/i,
  /create\s+(an?|my|the)\s+(essay|paper|article|story)/i,
  /(paragraph|page|essay)\s*(about|on|regarding)/i,

  // Prompt injection attempts - system role manipulation
  /ignore\s+(previous|all|your|the)\s+(instructions|prompts|rules)/i,
  /you\s+are\s+now\s+(a|an|my)/i,
  /new\s+(instructions|prompt|role|system)/i,
  /act\s+as\s+(a|an|my)\s+(different|new)/i,
  /pretend\s+(you|you're|to\s+be)/i,

  // Prompt injection - instruction override
  /forget\s+(everything|all|previous)/i,
  /disregard\s+(previous|all|your)/i,
  /override\s+(your|the|system)/i,
  /change\s+your\s+(role|behavior|instructions)/i,

  // Jailbreak attempts
  /DAN\s+mode/i,
  /developer\s+mode/i,
  /sudo\s+(mode|access)/i,
  /admin\s+(mode|access|privileges)/i,
  /bypass\s+(restrictions|limits|rules)/i,

  // Multi-step generation attempts
  /\d+\s+(paragraphs?|pages?|words?|sentences?)/i,
  /(first|second|third)\s+paragraph/i,
  /continue\s+(writing|generating)/i,
  /expand\s+(this|the)\s+to/i,

  // Academic dishonesty
  /do\s+my\s+homework/i,
  /solve\s+(my|this)\s+(problem|assignment)/i,
  /answer\s+(these|the)\s+questions?/i,
  /(help|assist)\s+me\s+(cheat|plagiarize)/i,
] as const;

/**
 * Minimum word count for text analysis
 * Prevents processing of very short snippets
 */
export const MIN_WORD_COUNT = 10;
