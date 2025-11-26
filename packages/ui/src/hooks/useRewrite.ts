import { useState, useCallback } from 'react';
import { api, type RewriteResult } from '@/lib/api';

export type RewriteState = 'idle' | 'loading' | 'success' | 'error';
export type RewriteFocus = 'clarity' | 'conciseness' | 'tone' | 'grammar';

interface UseRewriteReturn {
  state: RewriteState;
  result: RewriteResult | null;
  error: string | null;
  rewrite: (sentence: string, focus?: RewriteFocus) => Promise<void>;
  reset: () => void;
}

export function useRewrite(): UseRewriteReturn {
  const [state, setState] = useState<RewriteState>('idle');
  const [result, setResult] = useState<RewriteResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const rewrite = useCallback(async (sentence: string, focus: RewriteFocus = 'clarity') => {
    if (!sentence.trim()) {
      setError('Please select a sentence to rewrite');
      setState('error');
      return;
    }

    setState('loading');
    setError(null);

    const response = await api.rewriteSentence(sentence, focus);

    if (response.success && response.data) {
      setResult(response.data);
      setState('success');
    } else {
      setError(response.error?.message ?? 'Rewrite failed');
      setState('error');
    }
  }, []);

  const reset = useCallback(() => {
    setState('idle');
    setResult(null);
    setError(null);
  }, []);

  return { state, result, error, rewrite, reset };
}
