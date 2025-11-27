/**
 * Style Profile Analyzer
 *
 * Analyzes text against a target writing style profile
 * and provides feedback on style conformance.
 */

import type {
  StyleProfile,
  StyleProfileType,
  StyleFeedback,
  StyleIssue,
} from '@vectorwrite/shared';
import { STYLE_PROFILES, getStyleProfile } from '@vectorwrite/shared';
import type { ReadabilityResult } from '@vectorwrite/shared';

/**
 * Analyze text against a style profile
 */
export function analyzeStyle(
  readability: ReadabilityResult,
  profileType: StyleProfileType
): StyleFeedback {
  const profile = getStyleProfile(profileType);
  const issues: StyleIssue[] = [];
  const strengths: string[] = [];
  const suggestions: string[] = [];

  let totalScore = 100;

  // Check reading level
  const readingLevelResult = checkReadingLevel(readability, profile);
  if (readingLevelResult.issue) {
    issues.push(readingLevelResult.issue);
    totalScore -= readingLevelResult.penalty;
  } else if (readingLevelResult.strength) {
    strengths.push(readingLevelResult.strength);
  }

  // Check passive voice
  const passiveResult = checkPassiveVoice(readability, profile);
  if (passiveResult.issue) {
    issues.push(passiveResult.issue);
    totalScore -= passiveResult.penalty;
  } else if (passiveResult.strength) {
    strengths.push(passiveResult.strength);
  }

  // Check sentence length
  const sentenceLengthResult = checkSentenceLength(readability, profile);
  if (sentenceLengthResult.issue) {
    issues.push(sentenceLengthResult.issue);
    totalScore -= sentenceLengthResult.penalty;
  } else if (sentenceLengthResult.strength) {
    strengths.push(sentenceLengthResult.strength);
  }

  // Check complexity
  const complexityResult = checkComplexity(readability, profile);
  if (complexityResult.issue) {
    issues.push(complexityResult.issue);
    totalScore -= complexityResult.penalty;
  } else if (complexityResult.strength) {
    strengths.push(complexityResult.strength);
  }

  // Generate suggestions based on issues
  for (const issue of issues) {
    suggestions.push(issue.suggestion);
  }

  // Add profile-specific suggestions
  if (profile.type === 'academic' && readability.fleschReadingEase > 60) {
    suggestions.push('Consider using more sophisticated vocabulary for academic writing.');
  }
  if (profile.type === 'casual' && readability.fleschReadingEase < 50) {
    suggestions.push('Try simplifying your language for a more casual tone.');
  }

  const styleScore = Math.max(0, Math.min(100, Math.round(totalScore)));

  return {
    matchesStyle: styleScore >= 70,
    styleScore,
    issues,
    strengths,
    suggestions: [...new Set(suggestions)], // Remove duplicates
  };
}

/**
 * Check reading level against profile
 */
function checkReadingLevel(
  readability: ReadabilityResult,
  profile: StyleProfile
): { issue?: StyleIssue; strength?: string; penalty: number } {
  const { fleschKincaid } = readability;
  const { targetReadingLevel } = profile;

  if (fleschKincaid < targetReadingLevel.min) {
    return {
      issue: {
        type: 'reading_level',
        severity: 'medium',
        message: `Reading level (grade ${fleschKincaid.toFixed(1)}) is below the target range for ${profile.name} writing (grade ${targetReadingLevel.min}-${targetReadingLevel.max}).`,
        suggestion: `Consider using more sophisticated vocabulary and sentence structures to match ${profile.name} style.`,
      },
      penalty: 15,
    };
  }

  if (fleschKincaid > targetReadingLevel.max) {
    return {
      issue: {
        type: 'reading_level',
        severity: 'medium',
        message: `Reading level (grade ${fleschKincaid.toFixed(1)}) is above the target range for ${profile.name} writing (grade ${targetReadingLevel.min}-${targetReadingLevel.max}).`,
        suggestion: `Consider simplifying your language to better match ${profile.name} style.`,
      },
      penalty: 15,
    };
  }

  // Within range
  const distanceFromIdeal = Math.abs(fleschKincaid - targetReadingLevel.ideal);
  if (distanceFromIdeal <= 1) {
    return {
      strength: `Reading level is ideal for ${profile.name} writing.`,
      penalty: 0,
    };
  }

  return { penalty: 0 };
}

/**
 * Check passive voice usage against profile
 */
function checkPassiveVoice(
  readability: ReadabilityResult,
  profile: StyleProfile
): { issue?: StyleIssue; strength?: string; penalty: number } {
  // Estimate passive voice ratio (assuming ~10 sentences per analysis)
  const estimatedSentences = Math.max(1, readability.avgSentenceLength > 0 ? 10 : 1);
  const passiveRatio = readability.passiveVoiceCount / estimatedSentences;

  if (passiveRatio > profile.maxPassiveVoiceRatio) {
    const severity = passiveRatio > profile.maxPassiveVoiceRatio * 1.5 ? 'high' : 'medium';
    return {
      issue: {
        type: 'passive_voice',
        severity,
        message: `Passive voice usage (${readability.passiveVoiceCount} instances) is higher than recommended for ${profile.name} writing.`,
        suggestion: 'Convert passive constructions to active voice for more direct, engaging writing.',
      },
      penalty: severity === 'high' ? 15 : 10,
    };
  }

  if (readability.passiveVoiceCount === 0) {
    return {
      strength: 'Excellent use of active voice throughout.',
      penalty: 0,
    };
  }

  return { penalty: 0 };
}

/**
 * Check sentence length against profile
 */
function checkSentenceLength(
  readability: ReadabilityResult,
  profile: StyleProfile
): { issue?: StyleIssue; strength?: string; penalty: number } {
  const { avgSentenceLength } = readability;

  if (avgSentenceLength > profile.maxSentenceLength) {
    const severity = avgSentenceLength > profile.maxSentenceLength * 1.3 ? 'high' : 'medium';
    return {
      issue: {
        type: 'sentence_length',
        severity,
        message: `Average sentence length (${avgSentenceLength.toFixed(1)} words) exceeds the recommended maximum of ${profile.maxSentenceLength} words for ${profile.name} writing.`,
        suggestion: 'Break longer sentences into shorter, more digestible ones.',
      },
      penalty: severity === 'high' ? 15 : 10,
    };
  }

  if (avgSentenceLength < 8 && profile.type !== 'casual') {
    return {
      issue: {
        type: 'sentence_length',
        severity: 'low',
        message: `Sentences are quite short (avg ${avgSentenceLength.toFixed(1)} words). Consider varying sentence length for better flow.`,
        suggestion: 'Mix short and longer sentences for better rhythm and engagement.',
      },
      penalty: 5,
    };
  }

  return {
    strength: 'Sentence length is appropriate for the target style.',
    penalty: 0,
  };
}

/**
 * Check vocabulary complexity against profile
 */
function checkComplexity(
  readability: ReadabilityResult,
  profile: StyleProfile
): { issue?: StyleIssue; strength?: string; penalty: number } {
  const { complexWordRatio } = readability;

  // Define thresholds based on vocabulary complexity preference
  const thresholds = {
    simple: { maxComplexRatio: 0.1, maxSyllables: 1.5 },
    moderate: { maxComplexRatio: 0.2, maxSyllables: 1.7 },
    advanced: { maxComplexRatio: 0.35, maxSyllables: 2.0 },
  };

  const threshold = thresholds[profile.vocabularyComplexity];

  if (profile.vocabularyComplexity === 'simple' && complexWordRatio > threshold.maxComplexRatio) {
    return {
      issue: {
        type: 'vocabulary',
        severity: 'medium',
        message: `Vocabulary complexity (${(complexWordRatio * 100).toFixed(0)}% complex words) is higher than ideal for ${profile.name} writing.`,
        suggestion: 'Use simpler, more common words to improve accessibility.',
      },
      penalty: 10,
    };
  }

  if (profile.vocabularyComplexity === 'advanced' && complexWordRatio < 0.08) {
    return {
      issue: {
        type: 'vocabulary',
        severity: 'low',
        message: `Vocabulary may be too simple for ${profile.name} writing.`,
        suggestion: 'Consider using more precise, sophisticated terminology where appropriate.',
      },
      penalty: 5,
    };
  }

  return {
    strength: `Vocabulary complexity is appropriate for ${profile.name} writing.`,
    penalty: 0,
  };
}

/**
 * Get style recommendations based on current metrics
 */
export function getStyleRecommendations(
  readability: ReadabilityResult
): { recommendedStyle: StyleProfileType; confidence: number; reasoning: string }[] {
  const recommendations: { recommendedStyle: StyleProfileType; confidence: number; reasoning: string }[] = [];

  const profileTypes: StyleProfileType[] = ['academic', 'business', 'casual', 'creative', 'technical'];
  
  for (const type of profileTypes) {
    const profile = STYLE_PROFILES[type];
    const feedback = analyzeStyle(readability, type);
    
    if (feedback.styleScore >= 60) {
      recommendations.push({
        recommendedStyle: type,
        confidence: feedback.styleScore / 100,
        reasoning: feedback.strengths.length > 0 
          ? feedback.strengths[0] 
          : `Matches ${profile.name} style criteria`,
      });
    }
  }

  // Sort by confidence
  recommendations.sort((a, b) => b.confidence - a.confidence);

  return recommendations.slice(0, 3); // Return top 3
}
