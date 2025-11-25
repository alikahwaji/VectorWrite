/**
 * User-facing messages for academic integrity
 */
export const INTEGRITY_MESSAGES = {
  WELCOME:
    'VectorWrite helps you become a better writer by providing feedback on your work. It won\'t write for you—that\'s your job! 🎓',

  BLOCKED_REQUEST:
    'I can help you improve your writing, but I can\'t write it for you. Try submitting a sentence you\'ve written for feedback instead.',

  EXAMPLE_DISCLAIMER:
    'This is just an example pattern. Your sentence should reflect your own ideas and voice.',

  FEEDBACK_INTRO: 'Here\'s what I noticed about your sentence:',
} as const;

/**
 * Encouraging feedback headers based on score
 */
export const ENCOURAGEMENT = [
  'Great effort! Here\'s how you might refine this further.',
  'You\'re on the right track. Consider this suggestion.',
  'Nice work! One small thing to think about:',
  'Good start! Here\'s something to consider:',
] as const;

/**
 * Error messages
 */
export const ERROR_MESSAGES = {
  TEXT_TOO_LONG: 'Text exceeds maximum length',
  TEXT_TOO_SHORT: 'Text is too short for analysis',
  INVALID_INPUT: 'Invalid input provided',
  RATE_LIMIT: 'Too many requests. Please slow down.',
  MODEL_NOT_READY: 'AI models are still loading. Please wait.',
  PROCESSING_ERROR: 'An error occurred while processing your text.',
} as const;
