/**
 * Export Service
 *
 * Generates exportable reports in various formats (Markdown, JSON).
 * PDF generation would require additional dependencies.
 */

import type { ReadabilityResult } from '@vectorwrite/shared';
import type { DocumentStructure } from '../analyzers/paragraphAnalyzer.js';

/**
 * Export format options
 */
export type ExportFormat = 'markdown' | 'json' | 'html';

/**
 * Export request configuration
 */
export interface ExportRequest {
  text: string;
  format: ExportFormat;
  includeOriginal: boolean;
  includeReadability: boolean;
  includeStructure: boolean;
  includeHighlights: boolean;
  title?: string;
}

/**
 * Complete analysis data for export
 */
export interface ExportData {
  title: string;
  timestamp: number;
  wordCount: number;
  originalText?: string;
  readability?: ReadabilityResult;
  structure?: DocumentStructure;
  clarity?: {
    score: number;
    level: string;
    factors: string[];
  };
  tone?: {
    primary: string;
    confidence: number;
  };
  highlights?: Array<{
    type: string;
    message: string;
    severity: string;
  }>;
}

/**
 * Generate export in specified format
 */
export function generateExport(data: ExportData, format: ExportFormat): string {
  switch (format) {
    case 'markdown':
      return generateMarkdown(data);
    case 'json':
      return generateJSON(data);
    case 'html':
      return generateHTML(data);
    default:
      throw new Error(`Unsupported export format: ${format}`);
  }
}

/**
 * Generate Markdown report
 */
function generateMarkdown(data: ExportData): string {
  const lines: string[] = [];
  const date = new Date(data.timestamp).toLocaleDateString();

  lines.push(`# Writing Analysis Report`);
  lines.push('');
  lines.push(`**Title:** ${data.title}`);
  lines.push(`**Date:** ${date}`);
  lines.push(`**Word Count:** ${data.wordCount}`);
  lines.push('');

  // Summary Section
  lines.push('## Summary');
  lines.push('');

  if (data.clarity) {
    lines.push(`- **Clarity Score:** ${data.clarity.score}/100 (${data.clarity.level})`);
  }
  if (data.tone) {
    lines.push(`- **Tone:** ${data.tone.primary} (${Math.round(data.tone.confidence * 100)}% confidence)`);
  }
  if (data.readability) {
    lines.push(`- **Reading Level:** ${data.readability.grade}`);
    lines.push(`- **Flesch Reading Ease:** ${data.readability.fleschReadingEase}/100`);
  }
  lines.push('');

  // Readability Section
  if (data.readability) {
    lines.push('## Readability Metrics');
    lines.push('');
    lines.push('| Metric | Value |');
    lines.push('|--------|-------|');
    lines.push(`| Flesch-Kincaid Grade | ${data.readability.fleschKincaid} |`);
    lines.push(`| Flesch Reading Ease | ${data.readability.fleschReadingEase} |`);
    lines.push(`| Gunning Fog Index | ${data.readability.gunningFog} |`);
    lines.push(`| Avg. Sentence Length | ${data.readability.avgSentenceLength} words |`);
    lines.push(`| Avg. Syllables/Word | ${data.readability.avgSyllablesPerWord} |`);
    lines.push(`| Complex Word Ratio | ${Math.round(data.readability.complexWordRatio * 100)}% |`);
    lines.push(`| Passive Voice Count | ${data.readability.passiveVoiceCount} |`);
    lines.push('');
  }

  // Structure Section
  if (data.structure) {
    lines.push('## Document Structure');
    lines.push('');
    lines.push(`- **Paragraphs:** ${data.structure.paragraphCount}`);
    lines.push(`- **Avg. Paragraph Length:** ${data.structure.avgParagraphLength} words`);
    lines.push(`- **Avg. Sentences/Paragraph:** ${data.structure.avgSentencesPerParagraph}`);
    lines.push(`- **Has Introduction:** ${data.structure.hasIntroduction ? 'Yes' : 'No'}`);
    lines.push(`- **Has Conclusion:** ${data.structure.hasConclusion ? 'Yes' : 'No'}`);
    lines.push(`- **Overall Coherence:** ${data.structure.overallCoherence}%`);
    lines.push('');

    if (data.structure.structureSuggestions.length > 0) {
      lines.push('### Structure Suggestions');
      lines.push('');
      for (const suggestion of data.structure.structureSuggestions) {
        lines.push(`- ${suggestion}`);
      }
      lines.push('');
    }
  }

  // Highlights Section
  if (data.highlights && data.highlights.length > 0) {
    lines.push('## Key Findings');
    lines.push('');
    for (const highlight of data.highlights) {
      const emoji = highlight.severity === 'high' ? '🔴' : highlight.severity === 'medium' ? '🟡' : '🟢';
      lines.push(`${emoji} **${highlight.type}:** ${highlight.message}`);
    }
    lines.push('');
  }

  // Readability Issues
  if (data.readability?.issues && data.readability.issues.length > 0) {
    lines.push('## Readability Issues');
    lines.push('');
    for (const issue of data.readability.issues) {
      lines.push(`### ${issue.type.replace('_', ' ').toUpperCase()}`);
      lines.push('');
      lines.push(`> ${issue.sentence.slice(0, 100)}${issue.sentence.length > 100 ? '...' : ''}`);
      lines.push('');
      lines.push(`**Suggestion:** ${issue.suggestion}`);
      lines.push('');
    }
  }

  // Original Text
  if (data.originalText) {
    lines.push('## Original Text');
    lines.push('');
    lines.push('```');
    lines.push(data.originalText);
    lines.push('```');
    lines.push('');
  }

  // Footer
  lines.push('---');
  lines.push('');
  lines.push('*Generated by VectorWrite - Your local AI writing companion*');

  return lines.join('\n');
}

/**
 * Generate JSON report
 */
function generateJSON(data: ExportData): string {
  return JSON.stringify(data, null, 2);
}

/**
 * Generate HTML report
 */
function generateHTML(data: ExportData): string {
  const date = new Date(data.timestamp).toLocaleDateString();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Writing Analysis Report - ${escapeHtml(data.title)}</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      max-width: 800px;
      margin: 0 auto;
      padding: 2rem;
      line-height: 1.6;
      color: #333;
    }
    h1 { color: #2563eb; border-bottom: 2px solid #2563eb; padding-bottom: 0.5rem; }
    h2 { color: #1e40af; margin-top: 2rem; }
    .summary { background: #f0f9ff; padding: 1rem; border-radius: 8px; margin: 1rem 0; }
    .metric { display: flex; justify-content: space-between; padding: 0.5rem 0; border-bottom: 1px solid #e5e7eb; }
    .highlight { padding: 0.75rem; margin: 0.5rem 0; border-radius: 4px; }
    .highlight.high { background: #fef2f2; border-left: 4px solid #ef4444; }
    .highlight.medium { background: #fffbeb; border-left: 4px solid #f59e0b; }
    .highlight.low { background: #f0fdf4; border-left: 4px solid #22c55e; }
    .issue { background: #fafafa; padding: 1rem; margin: 1rem 0; border-radius: 8px; }
    .issue blockquote { margin: 0.5rem 0; padding: 0.5rem; background: #fff; border-left: 3px solid #d1d5db; }
    table { width: 100%; border-collapse: collapse; margin: 1rem 0; }
    th, td { padding: 0.75rem; text-align: left; border-bottom: 1px solid #e5e7eb; }
    th { background: #f9fafb; }
    .footer { margin-top: 3rem; padding-top: 1rem; border-top: 1px solid #e5e7eb; color: #6b7280; font-size: 0.875rem; }
    pre { background: #f9fafb; padding: 1rem; border-radius: 8px; overflow-x: auto; }
  </style>
</head>
<body>
  <h1>Writing Analysis Report</h1>
  
  <div class="summary">
    <p><strong>Title:</strong> ${escapeHtml(data.title)}</p>
    <p><strong>Date:</strong> ${date}</p>
    <p><strong>Word Count:</strong> ${data.wordCount}</p>
    ${data.clarity ? `<p><strong>Clarity Score:</strong> ${data.clarity.score}/100 (${data.clarity.level})</p>` : ''}
    ${data.tone ? `<p><strong>Tone:</strong> ${data.tone.primary} (${Math.round(data.tone.confidence * 100)}% confidence)</p>` : ''}
  </div>

  ${data.readability ? `
  <h2>Readability Metrics</h2>
  <table>
    <tr><th>Metric</th><th>Value</th></tr>
    <tr><td>Flesch-Kincaid Grade</td><td>${data.readability.fleschKincaid}</td></tr>
    <tr><td>Flesch Reading Ease</td><td>${data.readability.fleschReadingEase}/100</td></tr>
    <tr><td>Gunning Fog Index</td><td>${data.readability.gunningFog}</td></tr>
    <tr><td>Avg. Sentence Length</td><td>${data.readability.avgSentenceLength} words</td></tr>
    <tr><td>Reading Level</td><td>${data.readability.grade}</td></tr>
    <tr><td>Passive Voice Count</td><td>${data.readability.passiveVoiceCount}</td></tr>
  </table>
  ` : ''}

  ${data.structure ? `
  <h2>Document Structure</h2>
  <div class="metric"><span>Paragraphs</span><span>${data.structure.paragraphCount}</span></div>
  <div class="metric"><span>Avg. Paragraph Length</span><span>${data.structure.avgParagraphLength} words</span></div>
  <div class="metric"><span>Overall Coherence</span><span>${data.structure.overallCoherence}%</span></div>
  <div class="metric"><span>Has Introduction</span><span>${data.structure.hasIntroduction ? '✓' : '✗'}</span></div>
  <div class="metric"><span>Has Conclusion</span><span>${data.structure.hasConclusion ? '✓' : '✗'}</span></div>
  ` : ''}

  ${data.highlights && data.highlights.length > 0 ? `
  <h2>Key Findings</h2>
  ${data.highlights.map(h => `
    <div class="highlight ${h.severity}">
      <strong>${h.type}:</strong> ${escapeHtml(h.message)}
    </div>
  `).join('')}
  ` : ''}

  ${data.originalText ? `
  <h2>Original Text</h2>
  <pre>${escapeHtml(data.originalText)}</pre>
  ` : ''}

  <div class="footer">
    <p>Generated by VectorWrite - Your local AI writing companion</p>
  </div>
</body>
</html>`;
}

/**
 * Escape HTML special characters
 */
function escapeHtml(text: string): string {
  const htmlEntities: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  };
  return text.replace(/[&<>"']/g, (char) => htmlEntities[char]);
}

/**
 * Get file extension for format
 */
export function getFileExtension(format: ExportFormat): string {
  switch (format) {
    case 'markdown':
      return 'md';
    case 'json':
      return 'json';
    case 'html':
      return 'html';
    default:
      return 'txt';
  }
}

/**
 * Get MIME type for format
 */
export function getMimeType(format: ExportFormat): string {
  switch (format) {
    case 'markdown':
      return 'text/markdown';
    case 'json':
      return 'application/json';
    case 'html':
      return 'text/html';
    default:
      return 'text/plain';
  }
}
