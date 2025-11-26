import { useState, useCallback } from 'react';
import { api, type AnalysisResult, type AnalysisOptions } from '@/lib/api';

export type AnalysisState = 'idle' | 'loading' | 'success' | 'error';

interface UseAnalysisReturn {
  state: AnalysisState;
  result: AnalysisResult | null;
  error: string | null;
  processingTime: number | null;
  analyse: (text: string, options?: AnalysisOptions) => Promise<void>;
  reset: () => void;
}

export function useAnalysis(): UseAnalysisReturn {
  const [state, setState] = useState<AnalysisState>('idle');
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [processingTime, setProcessingTime] = useState<number | null>(null);

  const analyse = useCallback(async (text: string, options?: AnalysisOptions) => {
    if (!text.trim()) {
      setError('Please enter some text to analyse');
      setState('error');
      return;
    }

    setState('loading');
    setError(null);

    const response = await api.analyse(text, options);

    if (response.success && response.data) {
      setResult(response.data);
      setProcessingTime(response.meta?.processingTime ?? null);
      setState('success');
    } else {
      setError(response.error?.message ?? 'Analysis failed');
      setState('error');
    }
  }, []);

  const reset = useCallback(() => {
    setState('idle');
    setResult(null);
    setError(null);
    setProcessingTime(null);
  }, []);

  return { state, result, error, processingTime, analyse, reset };
}
