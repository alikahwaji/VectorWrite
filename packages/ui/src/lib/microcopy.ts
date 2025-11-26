/**
 * VectorWrite UX Microcopy Library
 *
 * Writing Style Guidelines:
 * - Tone: Warm, clear, helpful, non-judgemental
 * - Feedback: Point out issues, explain why, offer short example fixes
 * - Avoid "doing the work" or over-writing
 * - Always encourage reflection and improvement
 * - Use ESOL-friendly language (simple words, short sentences)
 */

// ============================================================================
// UI COMPONENT COPY
// ============================================================================

export const UI = {
  // Header & Navigation
  header: {
    title: 'VectorWrite',
    tagline: 'AI Writing Assistant',
  },

  // Connection States
  connection: {
    checking: 'Connecting...',
    connected: 'Connected',
    loading: 'Models loading...',
    disconnected: 'Offline',
    retryButton: 'Retry connection',
  },

  // Editor
  editor: {
    placeholder: `Start writing or paste your text here...

Try pasting an essay, article, or any text you'd like to improve.

VectorWrite will help you check:
• How clear your writing is
• The tone of your message
• How your text is organised
• Ways to make it better

Your text stays private — all processing happens on your device.`,
    wordCount: (count: number) => `${count} ${count === 1 ? 'word' : 'words'}`,
    charCount: (count: number) => `${count} ${count === 1 ? 'character' : 'characters'}`,
  },

  // Buttons
  buttons: {
    analyse: 'Analyse',
    analysing: 'Analysing...',
    getSuggestion: 'Get Suggestion',
    generating: 'Generating...',
    tryAgain: 'Try Again',
    newSuggestion: 'New Suggestion',
    copy: 'Copy',
    copied: 'Copied!',
    close: 'Close',
  },

  // Section Titles
  sections: {
    yourWriting: 'Your Writing',
    analysis: 'Analysis',
    clarity: 'Clarity Score',
    tone: 'Tone',
    readingLevel: 'Reading Level',
    structure: 'Structure',
    highlights: 'Things to Check',
    rewrite: 'Rewrite Suggestion',
  },

  // Empty States
  empty: {
    analysis: {
      title: 'No analysis yet',
      description: 'Write some text and click "Analyse" to get feedback',
    },
    rewrite: {
      title: 'Select a sentence',
      description: 'Click on a highlighted sentence to get rewrite ideas',
    },
  },

  // Loading States
  loading: {
    models: {
      title: 'Loading AI models',
      description: 'This may take a minute on first run. The models are being saved for offline use.',
    },
    analysis: 'Looking at your writing...',
    rewrite: 'Thinking of suggestions...',
  },

  // Error States
  errors: {
    offline: {
      title: 'Backend not connected',
      description: 'Make sure the VectorWrite backend is running on port 3847.',
    },
    analysisFailed: {
      title: 'Analysis failed',
      description: 'Something went wrong. Please try again.',
    },
    rewriteFailed: {
      title: 'Could not generate suggestion',
      description: 'Please try again with a different sentence.',
    },
    emptyText: 'Please enter some text to analyse',
    noSentence: 'Please select a sentence to rewrite',
  },

  // Footer
  footer: {
    tagline: 'VectorWrite — Privacy-first AI writing assistant',
    privacy: 'All processing happens locally',
  },

  // Processing Info
  meta: {
    processingTime: (ms: number) => `Analysed in ${ms}ms`,
  },
} as const;

// ============================================================================
// CLARITY FEEDBACK
// ============================================================================

export const CLARITY = {
  // Score Levels
  levels: {
    excellent: {
      label: 'Excellent',
      message: 'Your writing is very clear. Well done!',
    },
    good: {
      label: 'Good',
      message: 'Your writing is clear. A few small changes could make it even better.',
    },
    fair: {
      label: 'Fair',
      message: 'Some parts could be clearer. Look at the suggestions below.',
    },
    poor: {
      label: 'Needs Work',
      message: 'Your reader might find this hard to follow. Try the suggestions below.',
    },
  },

  // Issue Explanations
  factors: {
    longSentences: {
      issue: 'Long sentences reduce clarity',
      why: 'Long sentences are harder to follow. Readers may lose track of your point.',
      tip: 'Try breaking long sentences into two or three shorter ones.',
      example: {
        before: 'The project was delayed because the team had to wait for approval from management who were busy with other priorities.',
        after: 'The project was delayed. The team had to wait for approval from management, who were busy with other priorities.',
      },
    },
    passiveVoice: {
      issue: 'Passive voice detected',
      why: 'Passive voice can make writing feel distant or unclear about who did what.',
      tip: 'Try using active voice: say who does the action.',
      example: {
        before: 'The report was written by the team.',
        after: 'The team wrote the report.',
      },
    },
    complexWords: {
      issue: 'Some words may be hard to understand',
      why: 'Simpler words help more readers understand your message.',
      tip: 'Try replacing complex words with everyday alternatives.',
      example: {
        before: 'We need to utilise this methodology.',
        after: 'We need to use this method.',
      },
    },
    readabilityIssues: (count: number) => ({
      issue: `${count} readability ${count === 1 ? 'issue' : 'issues'} found`,
      why: 'These issues may slow down your reader.',
      tip: 'Check the highlighted sections and consider the suggestions.',
    }),
  },

  // Encouragement
  encouragement: [
    'Every edit makes your writing stronger.',
    'Clear writing takes practice. You\'re doing great!',
    'Small changes can make a big difference.',
    'Your reader will thank you for clear writing.',
  ],
} as const;

// ============================================================================
// TONE FEEDBACK
// ============================================================================

export const TONE = {
  // Tone Labels
  labels: {
    POSITIVE: 'Positive',
    NEGATIVE: 'Negative',
    NEUTRAL: 'Neutral',
    FORMAL: 'Formal',
    INFORMAL: 'Informal',
    CONFIDENT: 'Confident',
    TENTATIVE: 'Tentative',
  },

  // Tone Descriptions
  descriptions: {
    POSITIVE: 'Your writing sounds upbeat and encouraging.',
    NEGATIVE: 'Your writing has a critical or concerned tone.',
    NEUTRAL: 'Your writing is balanced and objective.',
    FORMAL: 'Your writing uses professional language.',
    INFORMAL: 'Your writing has a casual, friendly feel.',
    CONFIDENT: 'Your writing sounds sure and direct.',
    TENTATIVE: 'Your writing sounds uncertain or hesitant.',
  },

  // Tone Guidance
  guidance: {
    academic: {
      ideal: 'For academic writing, aim for a formal, confident, and objective tone.',
      tips: [
        'Avoid casual phrases like "kind of" or "pretty much".',
        'Use precise language instead of vague words.',
        'State your points directly.',
      ],
    },
    professional: {
      ideal: 'For professional emails, aim for a warm but professional tone.',
      tips: [
        'Be polite but direct.',
        'Avoid overly casual language.',
        'Match the formality of your reader.',
      ],
    },
    creative: {
      ideal: 'For creative writing, your tone can vary to match your story.',
      tips: [
        'Let your voice come through.',
        'Match tone to the mood of your scene.',
        'Be consistent within sections.',
      ],
    },
  },

  // Confidence Levels
  confidence: {
    high: (percent: number) => `${percent}% confident`,
    medium: (percent: number) => `${percent}% — this is a rough estimate`,
    low: (percent: number) => `${percent}% — tone is mixed or unclear`,
  },
} as const;

// ============================================================================
// READING LEVEL FEEDBACK
// ============================================================================

export const READING_LEVEL = {
  // Difficulty Labels
  difficulty: {
    easy: {
      label: 'Easy to read',
      description: 'Most readers will find this comfortable.',
    },
    standard: {
      label: 'Standard',
      description: 'Suitable for general audiences.',
    },
    difficult: {
      label: 'Advanced',
      description: 'May be challenging for some readers.',
    },
  },

  // Grade Explanations
  gradeExplanation: (grade: string) =>
    `This text is at a ${grade} reading level. This means a typical reader at that level should understand it.`,

  // Context-Specific Guidance
  guidance: {
    academic: 'Academic writing often needs complex ideas, but try to keep sentences clear.',
    general: 'For general audiences, aim for a reading level around Year 8-10.',
    technical: 'Technical writing can be complex, but define terms for your readers.',
    esol: 'For ESOL readers, simpler language helps understanding.',
  },

  // Metrics Explanation
  metrics: {
    fleschKincaid: 'Flesch-Kincaid shows the school year level needed to understand your text.',
    fleschReadingEase: 'Reading Ease scores from 0-100. Higher scores mean easier reading.',
    gunningFog: 'Gunning Fog estimates years of education needed to understand your text.',
  },
} as const;

// ============================================================================
// STRUCTURE FEEDBACK
// ============================================================================

export const STRUCTURE = {
  // Metrics Labels
  labels: {
    words: 'Words',
    sentences: 'Sentences',
    paragraphs: 'Paragraphs',
    avgSentenceLength: 'Average sentence length',
    sentenceVariety: 'Sentence variety',
  },

  // Sentence Length Guidance
  sentenceLength: {
    short: (avg: number) =>
      `Your average sentence is ${avg} words. Short sentences are punchy but may feel choppy.`,
    ideal: (avg: number) =>
      `Your average sentence is ${avg} words. This is a good length for readability.`,
    long: (avg: number) =>
      `Your average sentence is ${avg} words. Consider breaking some into shorter sentences.`,
  },

  // Variety Guidance
  variety: {
    low: 'Your sentences are similar lengths. Try mixing short and long sentences for better flow.',
    good: 'You have good sentence variety. This helps keep readers engaged.',
    high: 'You have excellent sentence variety. Your writing has good rhythm.',
  },

  // Paragraph Guidance
  paragraphs: {
    short: 'Short paragraphs are easier to read, especially on screens.',
    long: 'Long paragraphs can feel dense. Consider breaking them up.',
    varied: 'Your paragraph lengths vary well. This helps readers follow your ideas.',
  },
} as const;

// ============================================================================
// HIGHLIGHT MESSAGES
// ============================================================================

export const HIGHLIGHTS = {
  // Severity Labels
  severity: {
    high: 'Important',
    medium: 'Worth checking',
    low: 'Minor suggestion',
  },

  // Issue Types
  types: {
    longSentence: {
      title: 'Long sentence',
      message: (words: number) =>
        `This sentence has ${words} words. Consider splitting it.`,
      suggestion: 'Try breaking this into two sentences at a natural pause.',
    },
    passiveVoice: {
      title: 'Passive voice',
      message: 'This sentence uses passive voice.',
      suggestion: 'Try rewriting to show who does the action.',
    },
    complexWord: {
      title: 'Complex word',
      message: (word: string) => `"${word}" might be hard for some readers.`,
      suggestion: 'Consider using a simpler word if possible.',
    },
    adverbOveruse: {
      title: 'Adverb',
      message: 'This adverb might weaken your writing.',
      suggestion: 'Try using a stronger verb instead.',
    },
    readability: {
      title: 'Readability',
      message: (count: number) =>
        `Found ${count} readability ${count === 1 ? 'issue' : 'issues'}`,
      suggestion: 'Check the highlighted sections for ways to improve.',
    },
  },

  // No Issues
  noIssues: {
    title: 'Looking good!',
    message: 'No major issues found in your writing.',
  },
} as const;

// ============================================================================
// REWRITE SUGGESTIONS
// ============================================================================

export const REWRITE = {
  // Focus Options
  focus: {
    clarity: {
      label: 'Clarity',
      description: 'Make it clearer',
      prompt: 'Rewrite this sentence to be clearer and easier to understand.',
    },
    conciseness: {
      label: 'Concise',
      description: 'Make it shorter',
      prompt: 'Rewrite this sentence to be more concise while keeping the meaning.',
    },
    tone: {
      label: 'Tone',
      description: 'Improve tone',
      prompt: 'Rewrite this sentence with a more appropriate tone.',
    },
    grammar: {
      label: 'Grammar',
      description: 'Fix grammar',
      prompt: 'Rewrite this sentence with correct grammar.',
    },
  },

  // Labels
  labels: {
    original: 'Original',
    suggestion: 'Suggestion',
    focusOn: 'Focus on',
  },

  // Disclaimer
  disclaimer: {
    standard:
      'This is a suggestion to help you think. Always use your own judgement about what works best.',
    academic:
      'Remember: Your work should be your own. Use this as a starting point for your own rewrite.',
    learning:
      'Compare this suggestion with your original. What changed? Why might it work better?',
  },

  // Encouragement
  encouragement: [
    'Use this as inspiration, then write it in your own words.',
    'Think about why this version might be clearer.',
    'You don\'t have to use this exactly — adapt it to your style.',
    'What do you notice is different? Try applying that pattern elsewhere.',
  ],
} as const;

// ============================================================================
// ACADEMIC INTEGRITY MESSAGES
// ============================================================================

export const INTEGRITY = {
  // Core Principles
  principles: {
    title: 'Your Writing, Your Voice',
    message:
      'VectorWrite helps you improve your writing skills. It won\'t write for you.',
  },

  // Guardrail Messages
  guardrails: {
    tooLong:
      'This suggestion is limited to help you learn. Try working on smaller sections.',
    blockedRequest:
      'VectorWrite is designed to help you improve, not to write content for you.',
    encourageOwnership:
      'The best writing comes from your own ideas. Use suggestions as a guide, not a replacement.',
  },

  // Learning Focus
  learning: {
    reflect: 'Before using a suggestion, ask yourself: Why is this version better?',
    apply: 'Try to apply what you learn to other parts of your writing.',
    practice: 'Writing improves with practice. Each edit teaches you something.',
  },
} as const;

// ============================================================================
// ESOL-FRIENDLY ALTERNATIVES
// ============================================================================

export const ESOL = {
  // Simple Word Alternatives
  alternatives: {
    utilise: 'use',
    implement: 'do, start, or put in place',
    facilitate: 'help or make easier',
    demonstrate: 'show',
    subsequently: 'then or after',
    nevertheless: 'but or however',
    approximately: 'about',
    sufficient: 'enough',
    commence: 'start or begin',
    terminate: 'end or stop',
    endeavour: 'try',
    ascertain: 'find out',
    regarding: 'about',
    prior: 'before',
    subsequent: 'after',
    numerous: 'many',
    additional: 'more or extra',
    obtain: 'get',
    require: 'need',
    assist: 'help',
  },

  // Phrase Simplifications
  phrases: {
    'in order to': 'to',
    'due to the fact that': 'because',
    'at this point in time': 'now',
    'in the event that': 'if',
    'for the purpose of': 'to or for',
    'in spite of the fact that': 'although',
    'with regard to': 'about',
    'in the near future': 'soon',
    'a large number of': 'many',
    'the majority of': 'most',
  },

  // Guidance
  guidance: {
    title: 'Tips for Clear Writing',
    tips: [
      'Use short sentences when you can.',
      'Choose common words over fancy ones.',
      'Put the main point first.',
      'Use examples to explain ideas.',
      'Read your writing aloud — if you stumble, simplify.',
    ],
  },
} as const;

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Get a random encouragement message
 */
export function getRandomEncouragement(
  category: 'clarity' | 'rewrite' = 'clarity'
): string {
  const messages =
    category === 'clarity' ? CLARITY.encouragement : REWRITE.encouragement;
  return messages[Math.floor(Math.random() * messages.length)];
}

/**
 * Get clarity level info
 */
export function getClarityLevel(score: number): {
  level: keyof typeof CLARITY.levels;
  label: string;
  message: string;
} {
  let level: keyof typeof CLARITY.levels;
  if (score >= 80) level = 'excellent';
  else if (score >= 60) level = 'good';
  else if (score >= 40) level = 'fair';
  else level = 'poor';

  return {
    level,
    ...CLARITY.levels[level],
  };
}

/**
 * Get sentence length guidance
 */
export function getSentenceLengthGuidance(avgLength: number): string {
  if (avgLength < 12) return STRUCTURE.sentenceLength.short(avgLength);
  if (avgLength <= 20) return STRUCTURE.sentenceLength.ideal(avgLength);
  return STRUCTURE.sentenceLength.long(avgLength);
}

/**
 * Get variety guidance
 */
export function getVarietyGuidance(varietyScore: number): string {
  if (varietyScore < 0.3) return STRUCTURE.variety.low;
  if (varietyScore < 0.6) return STRUCTURE.variety.good;
  return STRUCTURE.variety.high;
}

/**
 * Format a disclaimer with context
 */
export function getDisclaimer(context: 'standard' | 'academic' | 'learning' = 'standard'): string {
  return REWRITE.disclaimer[context];
}
