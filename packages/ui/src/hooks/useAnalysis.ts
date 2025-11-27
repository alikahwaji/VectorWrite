import { useState, useCallback, useRef } from 'react';
import { api, type AnalysisResult, type AnalysisOptions } from '@/lib/api';

export type AnalysisState = 'idle' | 'loading' | 'success' | 'error' | 'rate_limited';

interface UseAnalysisReturn {
  state: AnalysisState;
  result: AnalysisResult | null;
  error: string | null;
  processingTime: number | null;
  rateLimitReset: number | null;
  queuePosition: number | null;
  analyse: (text: string, options?: AnalysisOptions) => Promise<void>;
  reset: () => void;
}

export function useAnalysis(): UseAnalysisReturn {
  const [state, setState] = useState<AnalysisState>('idle');
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [processingTime, setProcessingTime] = useState<number | null>(null);
  const [rateLimitReset, setRateLimitReset] = useState<number | null>(null);
  const [queuePosition, setQueuePosition] = useState<number | null>(null);

  // Track pending requests to prevent double-clicks
  const pendingRequestRef = useRef<AbortController | null>(null);
  // Track request ID to prevent stale results
  const currentRequestIdRef = useRef<number>(0);

  const analyse = useCallback(async (text: string, options?: AnalysisOptions) => {
    if (!text.trim()) {
      setError('Please enter some text to analyse');
      setState('error');
      return;
    }

    // Prevent double-click: abort previous request if still pending
    if (pendingRequestRef.current) {
      pendingRequestRef.current.abort();
      pendingRequestRef.current = null;
    }

    // Create new abort controller for this request
    const abortController = new AbortController();
    pendingRequestRef.current = abortController;

    // Generate unique request ID
    const requestId = ++currentRequestIdRef.current;

    setState('loading');
    setError(null);
    setRateLimitReset(null);
    setQueuePosition(null);

    try {
      const response = await api.analyse(text, options);

      // Check if this response is stale (newer request has been made)
      if (requestId !== currentRequestIdRef.current) {
        console.log('Discarding stale response');
        return;
      }

      // Clear pending request
      pendingRequestRef.current = null;

      // Parse queue position from headers if available
      const queueSize = response.headers?.['x-queue-total-size'];
      if (queueSize) {
        setQueuePosition(parseInt(queueSize, 10));
      }

      if (response.success && response.data) {
        setResult(response.data);
        setProcessingTime(response.meta?.processingTime ?? null);
        setState('success');
      } else if (response.error?.code === 'RATE_LIMITED') {
        // Handle rate limiting
        setState('rate_limited');
        setError(response.error?.message ?? 'Rate limit exceeded');

        // Parse rate limit reset time from error details
        const resetTime = response.error?.details?.resetTime;
        if (resetTime) {
          setRateLimitReset(resetTime as number);
        }
      } else {
        setError(response.error?.message ?? 'Analysis failed');
        setState('error');
      }
    } catch (err) {
      // Check if this response is stale
      if (requestId !== currentRequestIdRef.current) {
        return;
      }

      // Don't set error state if request was aborted
      if (err instanceof Error && err.name === 'AbortError') {
        return;
      }

      pendingRequestRef.current = null;
      setError(err instanceof Error ? err.message : 'Analysis failed');
      setState('error');
    }
  }, []);

  const reset = useCallback(() => {
    // Abort any pending request
    if (pendingRequestRef.current) {
      pendingRequestRef.current.abort();
      pendingRequestRef.current = null;
    }

    setState('idle');
    setResult(null);
    setError(null);
    setProcessingTime(null);
    setRateLimitReset(null);
    setQueuePosition(null);
  }, []);

  return {
    state,
    result,
    error,
    processingTime,
    rateLimitReset,
    queuePosition,
    analyse,
    reset,
  };
}
