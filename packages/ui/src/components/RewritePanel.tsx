import { useState } from 'react';
import { Sparkles, Copy, Check, RefreshCw } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';
import { useRewrite, type RewriteFocus } from '@/hooks/useRewrite';

interface RewritePanelProps {
  selectedSentence: string | null;
  onClose?: () => void;
}

const focusOptions: { value: RewriteFocus; label: string; description: string }[] = [
  { value: 'clarity', label: 'Clarity', description: 'Make it clearer' },
  { value: 'conciseness', label: 'Concise', description: 'Make it shorter' },
  { value: 'tone', label: 'Tone', description: 'Improve tone' },
  { value: 'grammar', label: 'Grammar', description: 'Fix grammar' },
];

export function RewritePanel({ selectedSentence, onClose }: RewritePanelProps) {
  const [focus, setFocus] = useState<RewriteFocus>('clarity');
  const [copied, setCopied] = useState(false);
  const { state, result, error, rewrite, reset } = useRewrite();

  const handleRewrite = () => {
    if (selectedSentence) {
      rewrite(selectedSentence, focus);
    }
  };

  const handleCopy = async () => {
    if (result?.rewritten) {
      await navigator.clipboard.writeText(result.rewritten);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleReset = () => {
    reset();
    setCopied(false);
  };

  if (!selectedSentence) {
    return (
      <Card className="border-dashed">
        <CardContent className="py-8">
          <div className="flex flex-col items-center text-center">
            <div className="rounded-full bg-surface-100 p-3 mb-3">
              <Sparkles className="h-6 w-6 text-surface-400" />
            </div>
            <h3 className="font-medium text-surface-900 mb-1">
              Select a sentence
            </h3>
            <p className="text-sm text-surface-500 max-w-[200px]">
              Click on a highlighted sentence in your text to get rewrite suggestions
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-base">
            <Sparkles className="h-4 w-4 text-brand-500" />
            Rewrite Suggestion
          </CardTitle>
          {onClose && (
            <Button variant="ghost" size="sm" onClick={onClose}>
              ✕
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Original sentence */}
        <div>
          <p className="text-xs font-medium text-surface-500 mb-1">Original</p>
          <p className="text-sm text-surface-700 bg-surface-50 rounded-lg p-3">
            {selectedSentence}
          </p>
        </div>

        {/* Focus selector */}
        <div>
          <p className="text-xs font-medium text-surface-500 mb-2">Focus on</p>
          <div className="flex flex-wrap gap-2">
            {focusOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => setFocus(option.value)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-sm font-medium transition-colors',
                  focus === option.value
                    ? 'bg-brand-500 text-white'
                    : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* Rewrite button */}
        {state === 'idle' && (
          <Button onClick={handleRewrite} className="w-full">
            <Sparkles className="h-4 w-4" />
            Get Suggestion
          </Button>
        )}

        {/* Loading state */}
        {state === 'loading' && (
          <Button disabled loading className="w-full">
            Generating...
          </Button>
        )}

        {/* Error state */}
        {state === 'error' && error && (
          <div className="space-y-3">
            <div className="rounded-lg bg-red-50 border border-red-200 p-3">
              <p className="text-sm text-red-700">{error}</p>
            </div>
            <Button variant="secondary" onClick={handleReset} className="w-full">
              <RefreshCw className="h-4 w-4" />
              Try Again
            </Button>
          </div>
        )}

        {/* Result */}
        {state === 'success' && result && (
          <div className="space-y-3 animate-fade-in">
            <div>
              <div className="flex items-center justify-between mb-1">
                <p className="text-xs font-medium text-surface-500">Suggestion</p>
                <Badge variant="secondary">{result.focus}</Badge>
              </div>
              <div className="relative">
                <p className="text-sm text-surface-900 bg-brand-50 border border-brand-200 rounded-lg p-3 pr-10">
                  {result.rewritten}
                </p>
                <button
                  onClick={handleCopy}
                  className="absolute top-2 right-2 p-1.5 rounded-md hover:bg-brand-100 transition-colors"
                  title="Copy to clipboard"
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-green-600" />
                  ) : (
                    <Copy className="h-4 w-4 text-brand-600" />
                  )}
                </button>
              </div>
            </div>

            {/* Disclaimer */}
            <p className="text-xs text-surface-500 italic">
              {result.note}
            </p>

            {/* Actions */}
            <div className="flex gap-2">
              <Button variant="secondary" onClick={handleReset} className="flex-1">
                <RefreshCw className="h-4 w-4" />
                New Suggestion
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
