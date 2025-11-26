/**
 * VectorWrite Prompt Templates
 *
 * Designed for Transformers.js pipelines with strict constraints:
 * - Short, deterministic outputs (max 40 tokens)
 * - Cannot generate full essays or extended content
 * - Focus on analysis, not generation
 * - Academic integrity preserved
 */

// ============================================================================
// GENERATION CONSTRAINTS
// ============================================================================

export const GENERATION_LIMITS = {
  /** Maximum tokens for any generation */
  MAX_NEW_TOKENS: 40,

  /** Temperature for deterministic output */
  TEMPERATURE: 0.3,

  /** Top-p sampling for focused output */
  TOP_P: 0.9,

  /** Repetition penalty to avoid loops */
  REPETITION_PENALTY: 1.2,

  /** Maximum input sentence length (characters) */
  MAX_INPUT_CHARS: 300,

  /** Maximum input words for any prompt */
  MAX_INPUT_WORDS: 50,
} as const;

// ============================================================================
// SENTENCE SIMPLIFICATION
// ============================================================================

/**
 * Simplification prompts for T5-small
 * Output: Single simplified sentence (max 40 tokens)
 */
export const SIMPLIFICATION = {
  /**
   * Basic clarity rewrite
   * Use: Long or complex sentences
   */
  clarity: (sentence: string): string =>
    `simplify: ${truncate(sentence, 200)}`,

  /**
   * Conciseness rewrite
   * Use: Wordy sentences
   */
  concise: (sentence: string): string =>
    `make concise: ${truncate(sentence, 200)}`,

  /**
   * Active voice conversion
   * Use: Passive voice sentences
   */
  activeVoice: (sentence: string): string =>
    `rewrite in active voice: ${truncate(sentence, 200)}`,

  /**
   * Plain English rewrite
   * Use: Jargon-heavy sentences
   */
  plainEnglish: (sentence: string): string =>
    `simplify to plain English: ${truncate(sentence, 200)}`,

  /**
   * ESOL-friendly rewrite
   * Use: Complex vocabulary
   */
  esolFriendly: (sentence: string): string =>
    `rewrite using simple words: ${truncate(sentence, 200)}`,
} as const;

// ============================================================================
// EXPLANATION PROMPTS
// ============================================================================

/**
 * Explanation prompts for unclear sections
 * Output: Brief explanation (max 40 tokens)
 */
export const EXPLANATION = {
  /**
   * Identify why a sentence is unclear
   * Use: Flagged clarity issues
   */
  whyUnclear: (sentence: string): string =>
    `explain why this is unclear: ${truncate(sentence, 150)}`,

  /**
   * Identify the main issue
   * Use: General feedback
   */
  mainIssue: (sentence: string): string =>
    `what is the main problem: ${truncate(sentence, 150)}`,

  /**
   * Suggest one improvement
   * Use: Actionable feedback
   */
  oneImprovement: (sentence: string): string =>
    `suggest one improvement: ${truncate(sentence, 150)}`,

  /**
   * Identify missing information
   * Use: Vague statements
   */
  whatsMissing: (sentence: string): string =>
    `what information is missing: ${truncate(sentence, 150)}`,
} as const;

// ============================================================================
// TONE ANALYSIS PROMPTS
// ============================================================================

/**
 * Tone analysis prompts
 * Note: Primary tone detection uses classification pipeline
 * These are supplementary for nuanced feedback
 */
export const TONE_ANALYSIS = {
  /**
   * Describe the tone briefly
   * Use: Tone summary
   */
  describeTone: (sentence: string): string =>
    `describe the tone in 5 words: ${truncate(sentence, 150)}`,

  /**
   * Check formality level
   * Use: Academic/professional context
   */
  formalityCheck: (sentence: string): string =>
    `is this formal or informal: ${truncate(sentence, 150)}`,

  /**
   * Identify tone issues
   * Use: Tone mismatch detection
   */
  toneIssue: (sentence: string): string =>
    `what tone issue exists: ${truncate(sentence, 150)}`,

  /**
   * Suggest tone adjustment
   * Use: Tone improvement
   */
  adjustTone: (sentence: string, targetTone: 'formal' | 'neutral' | 'friendly'): string =>
    `make more ${targetTone}: ${truncate(sentence, 150)}`,
} as const;

// ============================================================================
// COHERENCE ANALYSIS (EMBEDDING-BASED)
// ============================================================================

/**
 * Coherence check configurations for embedding comparisons
 * Uses cosine similarity between sentence embeddings
 */
export const COHERENCE = {
  /**
   * Thresholds for paragraph coherence
   */
  thresholds: {
    /** Sentences are strongly related */
    HIGH_COHERENCE: 0.7,

    /** Sentences are reasonably related */
    MODERATE_COHERENCE: 0.5,

    /** Sentences may be disconnected */
    LOW_COHERENCE: 0.3,

    /** Potential topic shift */
    TOPIC_SHIFT: 0.2,
  },

  /**
   * Interpret coherence score
   */
  interpret: (similarity: number): CoherenceResult => {
    if (similarity >= COHERENCE.thresholds.HIGH_COHERENCE) {
      return {
        level: 'high',
        message: 'These sentences flow well together.',
        suggestion: null,
      };
    }
    if (similarity >= COHERENCE.thresholds.MODERATE_COHERENCE) {
      return {
        level: 'moderate',
        message: 'These sentences are connected but could flow better.',
        suggestion: 'Consider adding a transition word or phrase.',
      };
    }
    if (similarity >= COHERENCE.thresholds.LOW_COHERENCE) {
      return {
        level: 'low',
        message: 'These sentences seem loosely connected.',
        suggestion: 'Check if these ideas belong in the same paragraph.',
      };
    }
    return {
      level: 'disconnected',
      message: 'These sentences appear to be about different topics.',
      suggestion: 'Consider starting a new paragraph or adding a clear transition.',
    };
  },

  /**
   * Transition word suggestions based on relationship
   */
  transitions: {
    addition: ['Also,', 'Furthermore,', 'In addition,', 'Moreover,'],
    contrast: ['However,', 'On the other hand,', 'In contrast,', 'Yet,'],
    cause: ['Therefore,', 'As a result,', 'Consequently,', 'Thus,'],
    example: ['For example,', 'For instance,', 'Specifically,', 'In particular,'],
    sequence: ['First,', 'Next,', 'Then,', 'Finally,'],
    summary: ['In summary,', 'Overall,', 'In conclusion,', 'To summarise,'],
  },
} as const;

interface CoherenceResult {
  level: 'high' | 'moderate' | 'low' | 'disconnected';
  message: string;
  suggestion: string | null;
}

// ============================================================================
// TECHNICAL WRITING CLARITY
// ============================================================================

/**
 * Technical writing prompts
 * Output: Brief, focused feedback (max 40 tokens)
 */
export const TECHNICAL_WRITING = {
  /**
   * Check for ambiguous pronouns
   * Use: Technical documentation
   */
  pronounCheck: (sentence: string): string =>
    `identify ambiguous pronouns: ${truncate(sentence, 150)}`,

  /**
   * Check for undefined terms
   * Use: First use of technical terms
   */
  termCheck: (sentence: string): string =>
    `list undefined technical terms: ${truncate(sentence, 150)}`,

  /**
   * Suggest clearer phrasing
   * Use: Vague technical statements
   */
  clarifyTechnical: (sentence: string): string =>
    `make this more precise: ${truncate(sentence, 150)}`,

  /**
   * Check instruction clarity
   * Use: Procedural writing
   */
  instructionCheck: (sentence: string): string =>
    `is this instruction clear: ${truncate(sentence, 150)}`,

  /**
   * Identify missing context
   * Use: Standalone statements
   */
  contextCheck: (sentence: string): string =>
    `what context is needed: ${truncate(sentence, 150)}`,
} as const;

// ============================================================================
// REFLECTIVE WRITING PROMPTS
// ============================================================================

/**
 * Prompts to encourage reflection (not generation)
 * These return questions for the user to consider
 */
/**
 * Reflection question categories
 */
export const REFLECTION_QUESTIONS = {
  clarity: [
    'What is the one thing you want your reader to understand?',
    'If you had to explain this to a friend, what would you say?',
    'Which words might confuse your reader?',
    'Can you say this in fewer words?',
  ],
  structure: [
    'Does each paragraph have one main idea?',
    'Is your most important point easy to find?',
    'Do your ideas flow in a logical order?',
    'Would headings help your reader navigate?',
  ],
  tone: [
    'How do you want your reader to feel?',
    'Does your tone match your purpose?',
    'Are you being too formal or too casual?',
    'Would you speak this way to your audience?',
  ],
  evidence: [
    'Have you supported your claims with evidence?',
    'Are your examples specific and relevant?',
    'Would a reader trust this statement?',
    'What might someone disagree with?',
  ],
  audience: [
    'Who is your reader?',
    'What does your reader already know?',
    'What does your reader need to know?',
    'What questions might your reader have?',
  ],
} as const;

export type ReflectionCategory = keyof typeof REFLECTION_QUESTIONS;

/**
 * Get a random reflection question from a category
 */
export function getReflectionQuestion(category: ReflectionCategory): string {
  const questions = REFLECTION_QUESTIONS[category];
  return questions[Math.floor(Math.random() * questions.length)];
}

export const REFLECTIVE = {
  /**
   * Question prompts for self-reflection
   * Use: Display to user for consideration
   */
  questions: REFLECTION_QUESTIONS,

  /**
   * Get a random reflection question
   */
  getQuestion: getReflectionQuestion,

  /**
   * Prompt to generate a reflection question (for AI)
   * Output: Single question (max 40 tokens)
   */
  generateQuestion: (sentence: string): string =>
    `ask one question about this writing: ${truncate(sentence, 100)}`,
} as const;

// ============================================================================
// ACADEMIC INTEGRITY GUARDS
// ============================================================================

/**
 * Patterns that indicate attempts to generate essays
 * These should be blocked
 */
export const GENERATION_BLOCKED_PATTERNS = [
  /write\s+(an?\s+)?(essay|paragraph|article|paper|report)/i,
  /generate\s+(an?\s+)?(essay|paragraph|article|paper|report)/i,
  /create\s+(an?\s+)?(essay|paragraph|article|paper|report)/i,
  /compose\s+(an?\s+)?(essay|paragraph|article|paper|report)/i,
  /draft\s+(an?\s+)?(essay|paragraph|article|paper|report)/i,
  /write\s+about\s+.{20,}/i,
  /explain\s+.{50,}/i,
  /discuss\s+.{30,}/i,
  /argue\s+(that|for|against)/i,
  /complete\s+(this|my)\s+(essay|assignment|homework)/i,
  /finish\s+(this|my)\s+(essay|assignment|homework)/i,
  /do\s+my\s+(essay|assignment|homework)/i,
] as const;

/**
 * Check if a prompt attempts to generate extended content
 */
export function isBlockedPrompt(input: string): boolean {
  return GENERATION_BLOCKED_PATTERNS.some((pattern) => pattern.test(input));
}

/**
 * Validate input before sending to pipeline
 */
export function validatePromptInput(input: string): ValidationResult {
  // Check for blocked patterns
  if (isBlockedPrompt(input)) {
    return {
      valid: false,
      reason: 'BLOCKED_PATTERN',
      message: 'VectorWrite helps improve your writing. It cannot write content for you.',
    };
  }

  // Check length
  if (input.length > GENERATION_LIMITS.MAX_INPUT_CHARS) {
    return {
      valid: false,
      reason: 'TOO_LONG',
      message: 'Please select a shorter section. Try one sentence at a time.',
    };
  }

  // Check word count
  const wordCount = input.trim().split(/\s+/).length;
  if (wordCount > GENERATION_LIMITS.MAX_INPUT_WORDS) {
    return {
      valid: false,
      reason: 'TOO_MANY_WORDS',
      message: 'Please select a shorter section. Try one sentence at a time.',
    };
  }

  // Check for empty input
  if (!input.trim()) {
    return {
      valid: false,
      reason: 'EMPTY',
      message: 'Please enter some text to analyse.',
    };
  }

  return { valid: true };
}

interface ValidationResult {
  valid: boolean;
  reason?: 'BLOCKED_PATTERN' | 'TOO_LONG' | 'TOO_MANY_WORDS' | 'EMPTY';
  message?: string;
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Truncate text to a maximum length
 */
function truncate(text: string, maxLength: number): string {
  const cleaned = text.trim().replace(/\s+/g, ' ');
  if (cleaned.length <= maxLength) return cleaned;
  return cleaned.slice(0, maxLength - 3) + '...';
}

/**
 * Prepare sentence for pipeline input
 */
export function prepareSentence(sentence: string): string {
  return sentence
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[""]/g, '"')
    .replace(/['']/g, "'");
}

/**
 * Build a complete prompt with validation
 */
export function buildPrompt(
  template: (input: string) => string,
  input: string
): { prompt: string } | { error: string } {
  const validation = validatePromptInput(input);

  if (!validation.valid) {
    return { error: validation.message ?? 'Invalid input' };
  }

  const prepared = prepareSentence(input);
  return { prompt: template(prepared) };
}

// ============================================================================
// PIPELINE CONFIGURATIONS
// ============================================================================

/**
 * Default generation configuration for T5-small
 */
export const T5_CONFIG = {
  max_new_tokens: GENERATION_LIMITS.MAX_NEW_TOKENS,
  temperature: GENERATION_LIMITS.TEMPERATURE,
  top_p: GENERATION_LIMITS.TOP_P,
  repetition_penalty: GENERATION_LIMITS.REPETITION_PENALTY,
  do_sample: true,
  num_beams: 1,
} as const;

/**
 * Configuration for classification pipeline
 */
export const CLASSIFIER_CONFIG = {
  topk: 2, // Return top 2 labels with scores
} as const;

/**
 * Configuration for embedding pipeline
 */
export const EMBEDDER_CONFIG = {
  pooling: 'mean' as const,
  normalize: true,
} as const;

// ============================================================================
// EXPORT ALL TEMPLATES
// ============================================================================

export const TEMPLATES = {
  simplification: SIMPLIFICATION,
  explanation: EXPLANATION,
  toneAnalysis: TONE_ANALYSIS,
  coherence: COHERENCE,
  technicalWriting: TECHNICAL_WRITING,
  reflective: REFLECTIVE,
} as const;

export default TEMPLATES;
