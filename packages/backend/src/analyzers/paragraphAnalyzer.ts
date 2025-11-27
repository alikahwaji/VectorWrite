/**
 * Paragraph-Level Feedback Analyzer
 *
 * Analyzes paragraph structure, coherence, and transitions.
 */

// Paragraph analysis utilities

/**
 * Analysis result for a single paragraph
 */
export interface ParagraphAnalysis {
  index: number;
  text: string;
  sentenceCount: number;
  wordCount: number;
  topicSentence: string | null;
  hasTopicSentence: boolean;
  coherenceScore: number;
  transitionQuality: 'strong' | 'weak' | 'missing';
  issues: ParagraphIssue[];
  suggestions: string[];
}

/**
 * Issue found in a paragraph
 */
export interface ParagraphIssue {
  type: 'length' | 'coherence' | 'transition' | 'topic_sentence' | 'structure';
  severity: 'low' | 'medium' | 'high';
  message: string;
}

/**
 * Overall document structure analysis
 */
export interface DocumentStructure {
  paragraphCount: number;
  avgParagraphLength: number;
  avgSentencesPerParagraph: number;
  hasIntroduction: boolean;
  hasConclusion: boolean;
  overallCoherence: number;
  paragraphs: ParagraphAnalysis[];
  structureSuggestions: string[];
}

/**
 * Common transition words and phrases
 */
const TRANSITION_WORDS = {
  addition: ['also', 'furthermore', 'moreover', 'additionally', 'in addition', 'besides'],
  contrast: ['however', 'nevertheless', 'on the other hand', 'conversely', 'although', 'but', 'yet'],
  cause: ['because', 'since', 'therefore', 'consequently', 'as a result', 'thus'],
  sequence: ['first', 'second', 'third', 'next', 'then', 'finally', 'subsequently'],
  example: ['for example', 'for instance', 'specifically', 'such as', 'namely'],
  conclusion: ['in conclusion', 'to summarize', 'in summary', 'overall', 'finally'],
};

/**
 * Analyze document structure at paragraph level
 */
export function analyzeDocumentStructure(text: string): DocumentStructure {
  const paragraphs = splitIntoParagraphs(text);
  
  if (paragraphs.length === 0) {
    return {
      paragraphCount: 0,
      avgParagraphLength: 0,
      avgSentencesPerParagraph: 0,
      hasIntroduction: false,
      hasConclusion: false,
      overallCoherence: 0,
      paragraphs: [],
      structureSuggestions: ['Add content to analyze.'],
    };
  }

  const analyzedParagraphs = paragraphs.map((para, index) => 
    analyzeParagraph(para, index, paragraphs)
  );

  const totalWords = analyzedParagraphs.reduce((sum, p) => sum + p.wordCount, 0);
  const totalSentences = analyzedParagraphs.reduce((sum, p) => sum + p.sentenceCount, 0);
  const avgCoherence = analyzedParagraphs.reduce((sum, p) => sum + p.coherenceScore, 0) / analyzedParagraphs.length;

  const structureSuggestions = generateStructureSuggestions(analyzedParagraphs);

  return {
    paragraphCount: paragraphs.length,
    avgParagraphLength: Math.round(totalWords / paragraphs.length),
    avgSentencesPerParagraph: Math.round((totalSentences / paragraphs.length) * 10) / 10,
    hasIntroduction: detectIntroduction(paragraphs[0]),
    hasConclusion: detectConclusion(paragraphs[paragraphs.length - 1]),
    overallCoherence: Math.round(avgCoherence),
    paragraphs: analyzedParagraphs,
    structureSuggestions,
  };
}

/**
 * Split text into paragraphs
 */
function splitIntoParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
}

/**
 * Analyze a single paragraph
 */
function analyzeParagraph(
  text: string,
  index: number,
  allParagraphs: string[]
): ParagraphAnalysis {
  const sentences = splitIntoSentences(text);
  const words = text.split(/\s+/).filter((w) => w.length > 0);
  const issues: ParagraphIssue[] = [];
  const suggestions: string[] = [];

  // Identify topic sentence (usually first sentence)
  const topicSentence = sentences.length > 0 ? sentences[0] : null;
  const hasTopicSentence = topicSentence ? isTopicSentence(topicSentence) : false;

  // Check transition quality
  const transitionQuality = analyzeTransition(text, index, allParagraphs);

  // Calculate coherence score
  const coherenceScore = calculateCoherence(sentences, topicSentence);

  // Check for issues
  if (words.length < 30 && index > 0 && index < allParagraphs.length - 1) {
    issues.push({
      type: 'length',
      severity: 'low',
      message: 'Paragraph is quite short. Consider expanding with more detail.',
    });
    suggestions.push('Add supporting details or examples to strengthen this paragraph.');
  }

  if (words.length > 200) {
    issues.push({
      type: 'length',
      severity: 'medium',
      message: 'Paragraph is quite long. Consider breaking it into smaller paragraphs.',
    });
    suggestions.push('Break this paragraph into two or more focused paragraphs.');
  }

  if (!hasTopicSentence && sentences.length > 2) {
    issues.push({
      type: 'topic_sentence',
      severity: 'low',
      message: 'Consider starting with a clear topic sentence.',
    });
    suggestions.push('Begin with a sentence that introduces the main idea of this paragraph.');
  }

  if (transitionQuality === 'missing' && index > 0) {
    issues.push({
      type: 'transition',
      severity: 'medium',
      message: 'This paragraph lacks a clear transition from the previous one.',
    });
    suggestions.push('Add a transition word or phrase to connect this paragraph to the previous one.');
  }

  if (coherenceScore < 50) {
    issues.push({
      type: 'coherence',
      severity: 'medium',
      message: 'Sentences in this paragraph may not flow well together.',
    });
    suggestions.push('Ensure each sentence relates to the topic sentence and flows logically.');
  }

  return {
    index,
    text,
    sentenceCount: sentences.length,
    wordCount: words.length,
    topicSentence,
    hasTopicSentence,
    coherenceScore,
    transitionQuality,
    issues,
    suggestions,
  };
}

/**
 * Split text into sentences
 */
function splitIntoSentences(text: string): string[] {
  return text.match(/[^.!?]+[.!?]+/g)?.map((s) => s.trim()) || [text];
}

/**
 * Check if a sentence is likely a topic sentence
 */
function isTopicSentence(sentence: string): boolean {
  const words = sentence.split(/\s+/);
  
  // Topic sentences are usually:
  // - Not too short (at least 5 words)
  // - Not starting with transition words
  // - Making a claim or statement
  
  if (words.length < 5) return false;
  
  const firstWord = words[0].toLowerCase();
  const transitionStarters = ['however', 'therefore', 'furthermore', 'additionally', 'also'];
  if (transitionStarters.includes(firstWord)) return false;
  
  // Check for claim indicators
  const claimIndicators = ['is', 'are', 'was', 'were', 'has', 'have', 'should', 'must', 'can'];
  const hasClaimIndicator = claimIndicators.some((ind) => 
    sentence.toLowerCase().includes(` ${ind} `)
  );
  
  return hasClaimIndicator || words.length >= 8;
}

/**
 * Analyze transition quality between paragraphs
 */
function analyzeTransition(
  text: string,
  index: number,
  _allParagraphs: string[]
): 'strong' | 'weak' | 'missing' {
  if (index === 0) return 'strong'; // First paragraph doesn't need transition
  
  const firstSentence = splitIntoSentences(text)[0]?.toLowerCase() || '';
  
  // Check for transition words
  const allTransitions = Object.values(TRANSITION_WORDS).flat();
  const hasTransition = allTransitions.some((t) => firstSentence.includes(t.toLowerCase()));
  
  if (hasTransition) return 'strong';
  
  // Check for pronoun references (this, that, these, those)
  const pronounRefs = ['this', 'that', 'these', 'those', 'such'];
  const hasPronounRef = pronounRefs.some((p) => 
    firstSentence.startsWith(p) || firstSentence.includes(` ${p} `)
  );
  
  if (hasPronounRef) return 'weak';
  
  return 'missing';
}

/**
 * Calculate coherence score for a paragraph
 */
function calculateCoherence(sentences: string[], topicSentence: string | null): number {
  if (sentences.length <= 1) return 100;
  if (!topicSentence) return 50;
  
  // Extract key words from topic sentence
  const topicWords = new Set(
    topicSentence
      .toLowerCase()
      .match(/\b[a-z]{4,}\b/g) || []
  );
  
  // Check how many sentences reference topic words
  let relatedSentences = 0;
  for (const sentence of sentences.slice(1)) {
    const sentenceWords = sentence.toLowerCase().match(/\b[a-z]{4,}\b/g) || [];
    const hasTopicWord = sentenceWords.some((w) => topicWords.has(w));
    if (hasTopicWord) relatedSentences++;
  }
  
  const coherenceRatio = relatedSentences / (sentences.length - 1);
  return Math.round(coherenceRatio * 100);
}

/**
 * Detect if paragraph is an introduction
 */
function detectIntroduction(paragraph: string): boolean {
  const lower = paragraph.toLowerCase();
  const introIndicators = [
    'this essay', 'this paper', 'this article', 'in this',
    'will discuss', 'will explore', 'will examine', 'will analyze',
    'the purpose', 'the goal', 'the aim',
  ];
  return introIndicators.some((ind) => lower.includes(ind));
}

/**
 * Detect if paragraph is a conclusion
 */
function detectConclusion(paragraph: string): boolean {
  const lower = paragraph.toLowerCase();
  const conclusionIndicators = [
    'in conclusion', 'to conclude', 'in summary', 'to summarize',
    'overall', 'finally', 'in the end', 'ultimately',
    'as shown', 'as demonstrated', 'this shows',
  ];
  return conclusionIndicators.some((ind) => lower.includes(ind));
}

/**
 * Generate structure suggestions based on analysis
 */
function generateStructureSuggestions(paragraphs: ParagraphAnalysis[]): string[] {
  const suggestions: string[] = [];
  
  if (paragraphs.length === 1) {
    suggestions.push('Consider breaking your text into multiple paragraphs for better organization.');
  }
  
  const shortParagraphs = paragraphs.filter((p) => p.wordCount < 30).length;
  if (shortParagraphs > paragraphs.length / 2) {
    suggestions.push('Many paragraphs are quite short. Consider combining related ideas.');
  }
  
  const missingTransitions = paragraphs.filter((p) => p.transitionQuality === 'missing').length;
  if (missingTransitions > 2) {
    suggestions.push('Add more transition words to improve flow between paragraphs.');
  }
  
  const lowCoherence = paragraphs.filter((p) => p.coherenceScore < 50).length;
  if (lowCoherence > 0) {
    suggestions.push('Some paragraphs could be more focused. Ensure each paragraph has one main idea.');
  }
  
  return suggestions;
}
