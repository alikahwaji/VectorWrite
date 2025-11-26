import { useState, useCallback } from 'react';
import { Search, AlertCircle } from 'lucide-react';
import { Header } from '@/components/Header';
import { Editor } from '@/components/Editor';
import { AnalysisPanel } from '@/components/AnalysisPanel';
import { RewritePanel } from '@/components/RewritePanel';
import { Button } from '@/components/ui/Button';
import { useAnalysis } from '@/hooks/useAnalysis';
import { useHealth } from '@/hooks/useHealth';

export default function App() {
  const [text, setText] = useState('');
  const [selectedSentence, setSelectedSentence] = useState<string | null>(null);
  const { connectionState, checkConnection } = useHealth();
  const { state: analysisState, result, error, processingTime, analyse } = useAnalysis();

  const handleAnalyse = useCallback(() => {
    analyse(text);
  }, [analyse, text]);

  const isDisabled = connectionState !== 'connected' || !text.trim();
  const isLoading = analysisState === 'loading';

  return (
    <div className="min-h-screen bg-surface-50">
      <Header
        connectionState={connectionState}
        onRetryConnection={checkConnection}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Offline banner */}
        {connectionState === 'disconnected' && (
          <div className="mb-6 rounded-xl bg-red-50 border border-red-200 p-4 flex items-start gap-3 animate-fade-in">
            <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-medium text-red-800">Backend not connected</h3>
              <p className="text-sm text-red-700 mt-1">
                Make sure the VectorWrite backend is running on port 3847.
                <button
                  onClick={checkConnection}
                  className="ml-2 underline hover:no-underline"
                >
                  Retry connection
                </button>
              </p>
            </div>
          </div>
        )}

        {/* Loading models banner */}
        {connectionState === 'loading' && (
          <div className="mb-6 rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 animate-fade-in">
            <div className="h-5 w-5 border-2 border-amber-500 border-t-transparent rounded-full animate-spin flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-medium text-amber-800">Loading AI models</h3>
              <p className="text-sm text-amber-700 mt-1">
                This may take a minute on first run. The models are being cached locally for offline use.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Editor */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-surface-900">
                Your Writing
              </h2>
              <Button
                onClick={handleAnalyse}
                disabled={isDisabled}
                loading={isLoading}
              >
                <Search className="h-4 w-4" />
                Analyse
              </Button>
            </div>

            <Editor
              value={text}
              onChange={setText}
              disabled={isLoading}
              placeholder="Start writing or paste your text here...

Try pasting an essay, article, or any text you'd like to improve. VectorWrite will analyse your writing for:

• Clarity and readability
• Tone and sentiment  
• Structure and flow
• Potential improvements

Your text stays completely private - all processing happens locally on your device."
            />

            {/* Error display */}
            {analysisState === 'error' && error && (
              <div className="rounded-xl bg-red-50 border border-red-200 p-4 animate-fade-in">
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
                  <div>
                    <h3 className="font-medium text-red-800">Analysis failed</h3>
                    <p className="text-sm text-red-700 mt-1">{error}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Processing time */}
            {processingTime && analysisState === 'success' && (
              <p className="text-xs text-surface-500 text-right">
                Analysed in {processingTime}ms
              </p>
            )}

            {/* Rewrite panel (mobile) */}
            <div className="lg:hidden">
              <RewritePanel
                selectedSentence={selectedSentence}
                onClose={() => setSelectedSentence(null)}
              />
            </div>
          </div>

          {/* Right: Analysis Panel */}
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-surface-900">
              Analysis
            </h2>

            <div className="space-y-4 max-h-[calc(100vh-200px)] overflow-y-auto pr-2">
              <AnalysisPanel
                result={result}
                loading={isLoading}
              />

              {/* Rewrite panel (desktop) */}
              <div className="hidden lg:block">
                <RewritePanel
                  selectedSentence={selectedSentence}
                  onClose={() => setSelectedSentence(null)}
                />
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-surface-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-surface-500">
            <p>
              VectorWrite — Privacy-first AI writing assistant
            </p>
            <p className="flex items-center gap-2">
              <span className="inline-block w-2 h-2 rounded-full bg-green-500" />
              All processing happens locally
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
