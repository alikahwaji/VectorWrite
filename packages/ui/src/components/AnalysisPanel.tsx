import {
  BookOpen,
  Gauge,
  MessageSquare,
  AlertTriangle,
  CheckCircle,
  Info,
  Layers,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';
import type { AnalysisResult } from '@/lib/api';

interface AnalysisPanelProps {
  result: AnalysisResult | null;
  loading?: boolean;
}

function ScoreRing({
  score,
  label,
  color,
}: {
  score: number;
  label: string;
  color: 'green' | 'amber' | 'red' | 'blue';
}) {
  const circumference = 2 * Math.PI * 40;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  const colorClasses = {
    green: 'stroke-green-500',
    amber: 'stroke-amber-500',
    red: 'stroke-red-500',
    blue: 'stroke-brand-500',
  };

  return (
    <div className="flex flex-col items-center">
      <div className="relative h-24 w-24">
        <svg className="h-24 w-24 -rotate-90 transform">
          <circle
            cx="48"
            cy="48"
            r="40"
            stroke="currentColor"
            strokeWidth="8"
            fill="none"
            className="text-surface-100"
          />
          <circle
            cx="48"
            cy="48"
            r="40"
            strokeWidth="8"
            fill="none"
            strokeLinecap="round"
            className={cn('transition-all duration-500', colorClasses[color])}
            style={{
              strokeDasharray: circumference,
              strokeDashoffset,
            }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-2xl font-bold text-surface-900">{score}</span>
        </div>
      </div>
      <span className="mt-2 text-sm font-medium text-surface-600">{label}</span>
    </div>
  );
}

function ClaritySection({ clarity }: { clarity: NonNullable<AnalysisResult['clarity']> }) {
  const levelColors = {
    excellent: 'green' as const,
    good: 'blue' as const,
    fair: 'amber' as const,
    poor: 'red' as const,
  };

  const levelBadges = {
    excellent: 'success' as const,
    good: 'default' as const,
    fair: 'warning' as const,
    poor: 'error' as const,
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Gauge className="h-4 w-4 text-brand-500" />
          Clarity Score
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          <ScoreRing
            score={clarity.score}
            label="Clarity"
            color={levelColors[clarity.level]}
          />
          <div className="flex-1 pl-4">
            <Badge variant={levelBadges[clarity.level]} className="mb-2">
              {clarity.level.charAt(0).toUpperCase() + clarity.level.slice(1)}
            </Badge>
            {clarity.factors.length > 0 && (
              <ul className="space-y-1 text-sm text-surface-600">
                {clarity.factors.map((factor, i) => (
                  <li key={i} className="flex items-start gap-1.5">
                    <Info className="mt-0.5 h-3 w-3 flex-shrink-0 text-surface-400" />
                    {factor}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ToneSection({ tone }: { tone: NonNullable<AnalysisResult['tone']> }) {
  const toneEmoji: Record<string, string> = {
    POSITIVE: '😊',
    NEGATIVE: '😔',
    NEUTRAL: '😐',
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <MessageSquare className="h-4 w-4 text-brand-500" />
          Tone Analysis
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-3">
          <span className="text-3xl">{toneEmoji[tone.primary] || '📝'}</span>
          <div>
            <p className="font-medium text-surface-900">
              {tone.primary.charAt(0) + tone.primary.slice(1).toLowerCase()}
            </p>
            <p className="text-sm text-surface-500">
              {Math.round(tone.confidence * 100)}% confidence
            </p>
          </div>
        </div>
        {Object.keys(tone.breakdown).length > 1 && (
          <div className="mt-3 space-y-2">
            {Object.entries(tone.breakdown).map(([label, score]) => (
              <div key={label} className="flex items-center gap-2">
                <span className="w-20 text-xs text-surface-600">
                  {label.charAt(0) + label.slice(1).toLowerCase()}
                </span>
                <div className="flex-1 h-2 bg-surface-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-brand-500 rounded-full transition-all duration-500"
                    style={{ width: `${score * 100}%` }}
                  />
                </div>
                <span className="w-10 text-xs text-surface-500 text-right">
                  {Math.round(score * 100)}%
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function ReadabilitySection({
  readability,
}: {
  readability: NonNullable<AnalysisResult['readability']>;
}) {
  const difficultyColors = {
    easy: 'success' as const,
    standard: 'default' as const,
    difficult: 'warning' as const,
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <BookOpen className="h-4 w-4 text-brand-500" />
          Reading Level
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between mb-3">
          <div>
            <p className="text-lg font-semibold text-surface-900">
              {readability.grade}
            </p>
            <Badge variant={difficultyColors[readability.difficulty]}>
              {readability.difficulty.charAt(0).toUpperCase() +
                readability.difficulty.slice(1)}
            </Badge>
          </div>
          <div className="text-right text-sm text-surface-600">
            <p>Flesch-Kincaid: {readability.fleschKincaid}</p>
            <p>Reading Ease: {readability.fleschReadingEase}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 text-sm">
          <div className="rounded-lg bg-surface-50 p-2">
            <p className="text-surface-500">Avg. Sentence</p>
            <p className="font-medium">{readability.avgSentenceLength} words</p>
          </div>
          <div className="rounded-lg bg-surface-50 p-2">
            <p className="text-surface-500">Passive Voice</p>
            <p className="font-medium">{readability.passiveVoiceCount} sentences</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function StructureSection({
  structure,
}: {
  structure: NonNullable<AnalysisResult['structure']>;
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Layers className="h-4 w-4 text-brand-500" />
          Structure
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg bg-surface-50 p-2">
            <p className="text-2xl font-bold text-brand-600">
              {structure.wordCount}
            </p>
            <p className="text-xs text-surface-500">Words</p>
          </div>
          <div className="rounded-lg bg-surface-50 p-2">
            <p className="text-2xl font-bold text-brand-600">
              {structure.sentenceCount}
            </p>
            <p className="text-xs text-surface-500">Sentences</p>
          </div>
          <div className="rounded-lg bg-surface-50 p-2">
            <p className="text-2xl font-bold text-brand-600">
              {structure.paragraphCount}
            </p>
            <p className="text-xs text-surface-500">Paragraphs</p>
          </div>
        </div>
        <div className="mt-3 text-sm text-surface-600">
          <p>
            Sentence variety:{' '}
            <span className="font-medium">
              {Math.round(structure.sentenceVariety * 100)}%
            </span>
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

function HighlightsSection({
  highlights,
}: {
  highlights: NonNullable<AnalysisResult['highlights']>;
}) {
  if (highlights.length === 0) {
    return (
      <Card>
        <CardContent className="py-6">
          <div className="flex items-center gap-2 text-green-600">
            <CheckCircle className="h-5 w-5" />
            <span className="font-medium">No major issues found!</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  const severityIcons = {
    high: <AlertTriangle className="h-4 w-4 text-red-500" />,
    medium: <AlertTriangle className="h-4 w-4 text-amber-500" />,
    low: <Info className="h-4 w-4 text-blue-500" />,
  };

  const severityColors = {
    high: 'border-l-red-500 bg-red-50',
    medium: 'border-l-amber-500 bg-amber-50',
    low: 'border-l-blue-500 bg-blue-50',
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <AlertTriangle className="h-4 w-4 text-amber-500" />
          Highlights
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {highlights.map((highlight, i) => (
            <div
              key={i}
              className={cn(
                'rounded-r-lg border-l-4 p-3',
                severityColors[highlight.severity]
              )}
            >
              <div className="flex items-start gap-2">
                {severityIcons[highlight.severity]}
                <div>
                  <p className="text-sm font-medium text-surface-900">
                    {highlight.message}
                  </p>
                  {highlight.count && (
                    <p className="text-xs text-surface-500">
                      {highlight.count} instance(s)
                    </p>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-4 animate-pulse">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="rounded-xl border border-surface-200 bg-white p-4">
          <div className="h-4 w-24 bg-surface-200 rounded mb-3" />
          <div className="h-20 bg-surface-100 rounded" />
        </div>
      ))}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="rounded-full bg-surface-100 p-4 mb-4">
        <BookOpen className="h-8 w-8 text-surface-400" />
      </div>
      <h3 className="text-lg font-medium text-surface-900 mb-1">
        No analysis yet
      </h3>
      <p className="text-sm text-surface-500 max-w-[200px]">
        Write some text and click "Analyse" to get feedback
      </p>
    </div>
  );
}

export function AnalysisPanel({ result, loading }: AnalysisPanelProps) {
  if (loading) {
    return <LoadingSkeleton />;
  }

  if (!result) {
    return <EmptyState />;
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {result.clarity && <ClaritySection clarity={result.clarity} />}
      {result.tone && <ToneSection tone={result.tone} />}
      {result.readability && <ReadabilitySection readability={result.readability} />}
      {result.structure && <StructureSection structure={result.structure} />}
      {result.highlights && <HighlightsSection highlights={result.highlights} />}
    </div>
  );
}
