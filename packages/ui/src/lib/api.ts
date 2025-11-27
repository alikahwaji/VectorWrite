/**
 * VectorWrite API Client
 * Handles all communication with the backend
 */

const API_BASE = '/api';

export interface AnalysisOptions {
  includeReadability?: boolean;
  includeTone?: boolean;
  includeClarity?: boolean;
  includeStructure?: boolean;
  includeHighlights?: boolean;
}

export interface ReadabilityIssue {
  type: 'long_sentence' | 'passive_voice' | 'complex_word' | 'adverb_overuse';
  sentence: string;
  position: { start: number; end: number };
  suggestion: string;
}

export interface AnalysisResult {
  readability?: {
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
  };
  clarity?: {
    score: number;
    level: 'excellent' | 'good' | 'fair' | 'poor';
    factors: string[];
  };
  tone?: {
    primary: string;
    confidence: number;
    breakdown: Record<string, number>;
  };
  structure?: {
    wordCount: number;
    sentenceCount: number;
    paragraphCount: number;
    avgSentenceLength: number;
    avgParagraphLength: number;
    sentenceVariety: number;
  };
  highlights?: Array<{
    type: string;
    count?: number;
    message: string;
    severity: 'high' | 'medium' | 'low';
  }>;
}

export interface RewriteResult {
  original: string;
  rewritten: string;
  focus: string;
  note: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
  meta?: {
    processingTime: number;
    textLength?: number;
    wordCount?: number;
    chunked?: boolean;
  };
  headers?: Record<string, string>;
}

export interface HealthStatus {
  status: 'ok' | 'loading' | 'degraded';
  version: string;
  pipelines: {
    ready: boolean;
  };
  uptime: number;
}

class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string = API_BASE) {
    this.baseUrl = baseUrl;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const url = `${this.baseUrl}${endpoint}`;

    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...options.headers,
        },
      });

      const data = await response.json();

      // Extract relevant headers
      const headers: Record<string, string> = {};
      const headerKeys = [
        'x-request-id',
        'x-ratelimit-limit',
        'x-ratelimit-remaining',
        'x-ratelimit-reset',
        'x-queue-total-size',
        'x-queue-ml-size',
        'x-queue-analysis-size',
        'x-queue-quick-size',
        'x-system-load',
      ];

      headerKeys.forEach((key) => {
        const value = response.headers.get(key);
        if (value) {
          headers[key] = value;
        }
      });

      if (!response.ok) {
        // Handle rate limiting
        if (response.status === 429) {
          const resetHeader = response.headers.get('retry-after');
          return {
            success: false,
            error: {
              code: 'RATE_LIMITED',
              message: data.error?.message || 'Rate limit exceeded. Please try again later.',
              details: {
                resetTime: resetHeader ? Date.now() + parseInt(resetHeader, 10) * 1000 : null,
              },
            },
            headers,
          };
        }

        return {
          success: false,
          error: data.error || {
            code: 'REQUEST_FAILED',
            message: `Request failed with status ${response.status}`,
          },
          headers,
        };
      }

      // Backend returns data directly, wrap it in ApiResponse format
      // Check if it's already wrapped (has success property)
      if ('success' in data) {
        return { ...data, headers };
      }

      return {
        success: true,
        data: data as T,
        headers,
      };
    } catch (error) {
      // Network error or offline
      if (error instanceof TypeError && error.message.includes('fetch')) {
        return {
          success: false,
          error: {
            code: 'NETWORK_ERROR',
            message: 'Unable to connect to VectorWrite. Please check if the backend is running.',
          },
        };
      }

      return {
        success: false,
        error: {
          code: 'UNKNOWN_ERROR',
          message: error instanceof Error ? error.message : 'An unknown error occurred',
        },
      };
    }
  }

  async checkHealth(): Promise<ApiResponse<HealthStatus>> {
    return this.request<HealthStatus>('/health');
  }

  async analyse(
    text: string,
    options?: AnalysisOptions
  ): Promise<ApiResponse<AnalysisResult>> {
    return this.request<AnalysisResult>('/analyse', {
      method: 'POST',
      body: JSON.stringify({ text, options }),
    });
  }

  async rewriteSentence(
    sentence: string,
    focus: 'clarity' | 'conciseness' | 'tone' | 'grammar' = 'clarity'
  ): Promise<ApiResponse<RewriteResult>> {
    return this.request<RewriteResult>('/rewriteSentence', {
      method: 'POST',
      body: JSON.stringify({ sentence, focus }),
    });
  }

  async getEmbedding(text: string): Promise<ApiResponse<{ embedding: number[]; dimensions: number }>> {
    return this.request('/embedding', {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
  }

  async compareSentences(
    original: string,
    revised: string
  ): Promise<ApiResponse<{ similarity: number; interpretation: string }>> {
    return this.request('/feedback/compare', {
      method: 'POST',
      body: JSON.stringify({ original, revised }),
    });
  }
}

export const api = new ApiClient();
