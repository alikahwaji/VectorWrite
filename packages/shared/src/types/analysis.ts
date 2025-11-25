/**
 * Readability analysis result
 */
export interface ReadabilityResult {
  fleschKincaid: number;
  fleschReadingEase: number;
  gunningFog: number;
  avgSentenceLength: number;
  avgSyllablesPerWord: number;
  complexWordRatio: number;
  passiveVoiceCount: number;
  grade: string;
  difficulty: 'easy' | 'standard' | 'difficult';
  issues: ReadabilityIssue[];
}

/**
 * Individual readability issue
 */
export interface ReadabilityIssue {
  type: 'long_sentence' | 'complex_word' | 'passive_voice' | 'adverb_overuse';
  sentence: string;
  position: TextPosition;
  suggestion: string;
}

/**
 * Text position for highlighting
 */
export interface TextPosition {
  start: number;
  end: number;
}

/**
 * Tone analysis result
 */
export interface ToneResult {
  primary: string;
  confidence: number;
  breakdown: Record<string, number>;
}

/**
 * Structure analysis result
 */
export interface StructureResult {
  sentenceCount: number;
  paragraphCount: number;
  avgParagraphLength: number;
  sentenceVariety: number;
}

/**
 * Complete analysis result
 */
export interface AnalysisResult {
  readability?: ReadabilityResult;
  tone?: ToneResult;
  structure?: StructureResult;
  issues: ReadabilityIssue[];
}

/**
 * Analysis options
 */
export interface AnalysisOptions {
  includeReadability: boolean;
  includeTone: boolean;
  includeStructure: boolean;
}
