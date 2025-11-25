/**
 * Feedback types available
 */
export type FeedbackType = 'clarity' | 'tone' | 'grammar' | 'structure';

/**
 * Context types for word alternatives
 */
export type ContextType = 'academic' | 'casual' | 'professional';

/**
 * Sentence feedback result
 */
export interface SentenceFeedback {
  original: string;
  feedbackType: FeedbackType;
  issues: FeedbackIssue[];
  overallScore: number;
  maxScore: number;
}

/**
 * Individual feedback issue
 */
export interface FeedbackIssue {
  type: string;
  explanation: string;
  example?: string;
  learnMore?: string;
}

/**
 * Word alternative suggestion
 */
export interface WordAlternative {
  word: string;
  definition: string;
  usage: string;
}

/**
 * Alternatives response
 */
export interface AlternativesResult {
  original: string;
  alternatives: WordAlternative[];
  note: string;
}

/**
 * Sentence comparison result
 */
export interface ComparisonResult {
  similarity: number;
  interpretation: string;
  improvements: string[];
}

/**
 * Batch analysis result item
 */
export interface BatchResultItem {
  sentence: string;
  issues: FeedbackIssue[];
  score: number;
}

/**
 * Batch analysis summary
 */
export interface BatchSummary {
  averageScore: number;
  commonIssues: string[];
}

/**
 * Complete batch result
 */
export interface BatchResult {
  results: BatchResultItem[];
  summary: BatchSummary;
}
