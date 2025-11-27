/**
 * Writing Style Profiles
 *
 * Predefined style profiles for different writing contexts.
 * Each profile defines target metrics and feedback adjustments.
 */

/**
 * Available style profile types
 */
export type StyleProfileType = 'academic' | 'business' | 'casual' | 'creative' | 'technical';

/**
 * Style profile configuration
 */
export interface StyleProfile {
  /** Profile identifier */
  type: StyleProfileType;
  /** Display name */
  name: string;
  /** Description of the style */
  description: string;
  /** Target audience */
  audience: string;
  /** Target reading level (Flesch-Kincaid grade) */
  targetReadingLevel: {
    min: number;
    max: number;
    ideal: number;
  };
  /** Target Flesch Reading Ease score */
  targetReadingEase: {
    min: number;
    max: number;
  };
  /** Formality level (0-1, where 1 is most formal) */
  formalityLevel: number;
  /** Maximum recommended passive voice percentage */
  maxPassiveVoiceRatio: number;
  /** Maximum recommended sentence length */
  maxSentenceLength: number;
  /** Whether contractions are acceptable */
  allowContractions: boolean;
  /** Whether first person is acceptable */
  allowFirstPerson: boolean;
  /** Vocabulary complexity preference */
  vocabularyComplexity: 'simple' | 'moderate' | 'advanced';
  /** Sentence variety importance (0-1) */
  sentenceVarietyImportance: number;
}

/**
 * Feedback adjustment based on style profile
 */
export interface StyleFeedback {
  /** Whether the text matches the target style */
  matchesStyle: boolean;
  /** Overall style match score (0-100) */
  styleScore: number;
  /** Specific style issues */
  issues: StyleIssue[];
  /** Positive aspects that match the style */
  strengths: string[];
  /** Suggestions for improvement */
  suggestions: string[];
}

/**
 * Individual style issue
 */
export interface StyleIssue {
  type: 'reading_level' | 'formality' | 'passive_voice' | 'sentence_length' | 'vocabulary' | 'structure';
  severity: 'low' | 'medium' | 'high';
  message: string;
  suggestion: string;
}

/**
 * Predefined style profiles
 */
export const STYLE_PROFILES: Record<StyleProfileType, StyleProfile> = {
  academic: {
    type: 'academic',
    name: 'Academic',
    description: 'Formal writing for essays, research papers, and scholarly work',
    audience: 'Professors, researchers, academic peers',
    targetReadingLevel: { min: 10, max: 16, ideal: 12 },
    targetReadingEase: { min: 30, max: 50 },
    formalityLevel: 0.9,
    maxPassiveVoiceRatio: 0.25,
    maxSentenceLength: 30,
    allowContractions: false,
    allowFirstPerson: false,
    vocabularyComplexity: 'advanced',
    sentenceVarietyImportance: 0.7,
  },
  business: {
    type: 'business',
    name: 'Business',
    description: 'Professional writing for reports, emails, and proposals',
    audience: 'Colleagues, clients, stakeholders',
    targetReadingLevel: { min: 8, max: 12, ideal: 10 },
    targetReadingEase: { min: 45, max: 65 },
    formalityLevel: 0.7,
    maxPassiveVoiceRatio: 0.15,
    maxSentenceLength: 25,
    allowContractions: false,
    allowFirstPerson: true,
    vocabularyComplexity: 'moderate',
    sentenceVarietyImportance: 0.5,
  },
  casual: {
    type: 'casual',
    name: 'Casual',
    description: 'Informal writing for blogs, personal essays, and social media',
    audience: 'General readers, friends, online community',
    targetReadingLevel: { min: 6, max: 10, ideal: 8 },
    targetReadingEase: { min: 60, max: 80 },
    formalityLevel: 0.3,
    maxPassiveVoiceRatio: 0.1,
    maxSentenceLength: 20,
    allowContractions: true,
    allowFirstPerson: true,
    vocabularyComplexity: 'simple',
    sentenceVarietyImportance: 0.8,
  },
  creative: {
    type: 'creative',
    name: 'Creative',
    description: 'Expressive writing for fiction, poetry, and creative non-fiction',
    audience: 'Readers seeking entertainment or artistic expression',
    targetReadingLevel: { min: 6, max: 14, ideal: 9 },
    targetReadingEase: { min: 50, max: 75 },
    formalityLevel: 0.4,
    maxPassiveVoiceRatio: 0.2,
    maxSentenceLength: 35,
    allowContractions: true,
    allowFirstPerson: true,
    vocabularyComplexity: 'moderate',
    sentenceVarietyImportance: 0.9,
  },
  technical: {
    type: 'technical',
    name: 'Technical',
    description: 'Clear writing for documentation, manuals, and technical guides',
    audience: 'Developers, engineers, technical users',
    targetReadingLevel: { min: 8, max: 12, ideal: 10 },
    targetReadingEase: { min: 40, max: 60 },
    formalityLevel: 0.6,
    maxPassiveVoiceRatio: 0.2,
    maxSentenceLength: 25,
    allowContractions: false,
    allowFirstPerson: false,
    vocabularyComplexity: 'moderate',
    sentenceVarietyImportance: 0.4,
  },
};

/**
 * Get a style profile by type
 */
export function getStyleProfile(type: StyleProfileType): StyleProfile {
  return STYLE_PROFILES[type];
}

/**
 * Get all available style profiles
 */
export function getAllStyleProfiles(): StyleProfile[] {
  return Object.values(STYLE_PROFILES);
}
