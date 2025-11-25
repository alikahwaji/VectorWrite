# UX Principles for Student-Friendly Feedback

## Design Philosophy

VectorWrite should feel like a **supportive writing tutor**, not a grading robot or an AI that does the work for you.

---

## Core UX Principles

### 1. Encouraging, Not Critical

**❌ Bad:** "This sentence has 5 errors."  
**✅ Good:** "Here are some ways to make this sentence even stronger."

```typescript
// packages/ui/src/utils/toneMapper.ts

export function getEncouragingHeader(score: number): string {
  if (score >= 8) return "Excellent work! 🌟";
  if (score >= 6) return "Good progress! Here's a suggestion:";
  if (score >= 4) return "You're getting there! Consider this:";
  return "Let's work on this together:";
}

export function getActionableMessage(issueType: string): string {
  const messages: Record<string, string> = {
    passive_voice: "Try putting the 'doer' at the start of your sentence.",
    long_sentence: "Can you split this into two shorter thoughts?",
    complex_word: "Would a simpler word work here?",
    unclear_subject: "Who or what is this sentence about?",
  };
  return messages[issueType] || "Think about how you might revise this.";
}
```

### 2. Progressive Disclosure

Show simple feedback first, with details available on demand.

```tsx
// packages/ui/src/components/Feedback/ProgressiveFeedback.tsx
import React, { useState } from 'react';

interface Props {
  summary: string;
  details: string;
  example?: string;
  learnMore?: string;
}

export function ProgressiveFeedback({ summary, details, example, learnMore }: Props) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="feedback-container">
      {/* Always visible: Simple summary */}
      <div className="summary">
        <p>{summary}</p>
        <button onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Show less' : 'Tell me more'}
        </button>
      </div>

      {/* Expandable: Detailed explanation */}
      {expanded && (
        <div className="details animate-slideDown">
          <p>{details}</p>
          
          {example && (
            <div className="example-box">
              <span className="label">Example:</span>
              <code>{example}</code>
            </div>
          )}
          
          {learnMore && (
            <a href={learnMore} className="learn-more">
              📚 Learn more about this
            </a>
          )}
        </div>
      )}
    </div>
  );
}
```

### 3. Visual Hierarchy

Use color and icons to communicate at a glance.

```css
/* packages/ui/src/styles/feedback.css */

.feedback-card {
  --color-suggestion: #3b82f6;  /* Blue - neutral suggestion */
  --color-strength: #10b981;    /* Green - positive */
  --color-consider: #f59e0b;    /* Amber - needs attention */
  --color-focus: #ef4444;       /* Red - important issue */
}

.feedback-card[data-severity="low"] {
  border-left: 4px solid var(--color-suggestion);
}

.feedback-card[data-severity="medium"] {
  border-left: 4px solid var(--color-consider);
}

.feedback-card[data-severity="high"] {
  border-left: 4px solid var(--color-focus);
}

.feedback-card[data-type="strength"] {
  border-left: 4px solid var(--color-strength);
  background: rgba(16, 185, 129, 0.05);
}
```

### 4. Inline Highlighting

Show issues in context, not just in a sidebar.

```tsx
// packages/ui/src/components/Editor/SentenceHighlight.tsx
import React from 'react';

interface Issue {
  start: number;
  end: number;
  type: string;
  message: string;
}

interface Props {
  text: string;
  issues: Issue[];
  onIssueClick: (issue: Issue) => void;
}

export function SentenceHighlight({ text, issues, onIssueClick }: Props) {
  // Sort issues by position
  const sortedIssues = [...issues].sort((a, b) => a.start - b.start);
  
  const segments: React.ReactNode[] = [];
  let lastEnd = 0;

  for (const issue of sortedIssues) {
    // Text before issue
    if (issue.start > lastEnd) {
      segments.push(
        <span key={`text-${lastEnd}`}>
          {text.slice(lastEnd, issue.start)}
        </span>
      );
    }

    // Highlighted issue
    segments.push(
      <span
        key={`issue-${issue.start}`}
        className={`highlight highlight-${issue.type}`}
        onClick={() => onIssueClick(issue)}
        title={issue.message}
      >
        {text.slice(issue.start, issue.end)}
      </span>
    );

    lastEnd = issue.end;
  }

  // Remaining text
  if (lastEnd < text.length) {
    segments.push(
      <span key={`text-${lastEnd}`}>{text.slice(lastEnd)}</span>
    );
  }

  return <div className="highlighted-text">{segments}</div>;
}
```

### 5. Readability Dashboard

Visual, scannable metrics.

```tsx
// packages/ui/src/components/Analysis/ReadabilityScore.tsx
import React from 'react';

interface Props {
  score: number;
  gradeLevel: number;
  label: string;
}

export function ReadabilityScore({ score, gradeLevel, label }: Props) {
  const getScoreColor = (s: number) => {
    if (s >= 70) return 'text-green-600';
    if (s >= 50) return 'text-amber-600';
    return 'text-red-600';
  };

  const getGradeEmoji = (g: number) => {
    if (g <= 6) return '📗'; // Easy
    if (g <= 10) return '📘'; // Medium
    return '📕'; // Advanced
  };

  return (
    <div className="readability-card">
      <div className="score-circle">
        <span className={`text-3xl font-bold ${getScoreColor(score)}`}>
          {score}
        </span>
        <span className="text-sm text-gray-500">/100</span>
      </div>
      
      <div className="score-details">
        <p className="font-medium">{label}</p>
        <p className="text-sm text-gray-600">
          {getGradeEmoji(gradeLevel)} Grade {gradeLevel} reading level
        </p>
      </div>
      
      <div className="score-bar">
        <div 
          className="score-fill"
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  );
}
```

### 6. Contextual Help

Explain *why* something matters.

```tsx
// packages/ui/src/components/Feedback/ExplanationTooltip.tsx
import React from 'react';
import * as Tooltip from '@radix-ui/react-tooltip';

interface Props {
  term: string;
  explanation: string;
  children: React.ReactNode;
}

const EXPLANATIONS: Record<string, string> = {
  passive_voice: 
    "Passive voice puts the action's receiver first. While sometimes useful, " +
    "active voice often makes writing clearer and more engaging.",
  
  flesch_kincaid:
    "This score estimates the U.S. grade level needed to understand your text. " +
    "Lower scores mean more people can easily read your writing.",
  
  sentence_variety:
    "Mixing short and long sentences creates rhythm and keeps readers engaged. " +
    "Too many similar-length sentences can feel monotonous.",
};

export function ExplanationTooltip({ term, explanation, children }: Props) {
  return (
    <Tooltip.Provider>
      <Tooltip.Root>
        <Tooltip.Trigger asChild>
          <span className="underline-dotted cursor-help">{children}</span>
        </Tooltip.Trigger>
        <Tooltip.Portal>
          <Tooltip.Content className="tooltip-content">
            <p className="font-medium">{term}</p>
            <p className="text-sm">{explanation || EXPLANATIONS[term]}</p>
            <Tooltip.Arrow className="tooltip-arrow" />
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}
```

---

## Interaction Patterns

### Debounced Analysis

Don't analyze on every keystroke—wait for pauses.

```typescript
// packages/ui/src/hooks/useDebounce.ts
import { useState, useEffect } from 'react';

export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}

// Usage in editor
const debouncedText = useDebounce(editorText, 800); // 800ms delay

useEffect(() => {
  if (debouncedText.length > 10) {
    analyzeText(debouncedText);
  }
}, [debouncedText]);
```

### Loading States

Show progress, not spinners.

```tsx
// packages/ui/src/components/common/AnalysisProgress.tsx
import React from 'react';

interface Props {
  stage: 'readability' | 'tone' | 'structure' | 'complete';
}

const STAGES = ['readability', 'tone', 'structure', 'complete'];

export function AnalysisProgress({ stage }: Props) {
  const currentIndex = STAGES.indexOf(stage);

  return (
    <div className="analysis-progress">
      {STAGES.slice(0, -1).map((s, i) => (
        <div 
          key={s}
          className={`stage ${i <= currentIndex ? 'complete' : 'pending'}`}
        >
          <span className="stage-icon">
            {i < currentIndex ? '✓' : i === currentIndex ? '⋯' : '○'}
          </span>
          <span className="stage-label capitalize">{s}</span>
        </div>
      ))}
    </div>
  );
}
```

### Empty States

Guide users when there's nothing to show.

```tsx
// packages/ui/src/components/Feedback/EmptyFeedback.tsx
import React from 'react';

export function EmptyFeedback() {
  return (
    <div className="empty-state">
      <div className="icon">✍️</div>
      <h3>Ready to help!</h3>
      <p>
        Start typing or paste your text in the editor. 
        I'll provide feedback as you write.
      </p>
      <div className="tips">
        <p className="text-sm text-gray-500">Tips:</p>
        <ul className="text-sm">
          <li>Write at least one complete sentence</li>
          <li>Click on highlighted text for specific feedback</li>
          <li>Use the sidebar to see overall metrics</li>
        </ul>
      </div>
    </div>
  );
}
```

---

## Accessibility

```tsx
// packages/ui/src/components/Feedback/AccessibleFeedback.tsx
import React from 'react';

interface Props {
  feedback: Feedback;
}

export function AccessibleFeedback({ feedback }: Props) {
  return (
    <article 
      role="article"
      aria-label={`Feedback: ${feedback.type}`}
      className="feedback-card"
    >
      <header>
        <h3 id={`feedback-${feedback.id}-title`}>
          {feedback.title}
        </h3>
      </header>
      
      <div 
        role="region"
        aria-labelledby={`feedback-${feedback.id}-title`}
      >
        <p>{feedback.explanation}</p>
        
        {feedback.example && (
          <div role="note" aria-label="Example">
            <code>{feedback.example}</code>
          </div>
        )}
      </div>
      
      <footer>
        <button
          aria-label="Dismiss this feedback"
          onClick={() => {/* dismiss */}}
        >
          Dismiss
        </button>
      </footer>
    </article>
  );
}
```

---

## Mobile Considerations

```css
/* packages/ui/src/styles/responsive.css */

/* Stack layout on mobile */
@media (max-width: 768px) {
  .app-layout {
    flex-direction: column;
  }
  
  .editor-panel {
    min-height: 50vh;
  }
  
  .feedback-panel {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    max-height: 40vh;
    border-radius: 16px 16px 0 0;
    box-shadow: 0 -4px 20px rgba(0, 0, 0, 0.1);
  }
  
  /* Larger touch targets */
  .feedback-card {
    padding: 16px;
    margin-bottom: 12px;
  }
  
  button, .clickable {
    min-height: 44px;
    min-width: 44px;
  }
}
```
