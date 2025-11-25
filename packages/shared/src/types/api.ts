import type { AnalysisOptions, AnalysisResult } from './analysis';
import type {
  FeedbackType,
  ContextType,
  SentenceFeedback,
  AlternativesResult,
  ComparisonResult,
  BatchResult,
} from './feedback';

/**
 * Generic API response wrapper
 */
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
  meta?: ResponseMeta;
}

/**
 * API error structure
 */
export interface ApiError {
  code: string;
  message: string;
  field?: string;
  details?: Record<string, unknown>;
}

/**
 * Response metadata
 */
export interface ResponseMeta {
  processingTime: number;
  textLength?: number;
}

/**
 * Health check response
 */
export interface HealthResponse {
  status: 'ok' | 'degraded' | 'error';
  version: string;
  models: {
    classifier: 'ready' | 'loading' | 'error';
    generator: 'ready' | 'loading' | 'error';
    embedder: 'ready' | 'loading' | 'error';
  };
  uptime: number;
}

// Request types

export interface AnalyzeRequest {
  text: string;
  options?: Partial<AnalysisOptions>;
}

export interface SentenceFeedbackRequest {
  sentence: string;
  context?: string;
  feedbackType: FeedbackType;
}

export interface AlternativesRequest {
  word: string;
  sentence: string;
  context: ContextType;
}

export interface CompareRequest {
  original: string;
  revised: string;
}

export interface BatchAnalyzeRequest {
  sentences: string[];
}

// Response types (using ApiResponse wrapper)

export type AnalyzeResponse = ApiResponse<AnalysisResult>;
export type SentenceFeedbackResponse = ApiResponse<SentenceFeedback>;
export type AlternativesResponse = ApiResponse<AlternativesResult>;
export type CompareResponse = ApiResponse<ComparisonResult>;
export type BatchAnalyzeResponse = ApiResponse<BatchResult>;
