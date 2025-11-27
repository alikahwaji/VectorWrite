/**
 * Progress Tracking Service
 *
 * Tracks writing improvement over time using local storage.
 * All data stays on the user's device - no cloud sync.
 */

import { logger } from '../utils/logger.js';

/**
 * A single writing session record
 */
export interface WritingSession {
  id: string;
  timestamp: number;
  wordCount: number;
  clarityScore: number;
  readabilityScore: number;
  toneConfidence: number;
  issuesFound: number;
  passiveVoiceCount: number;
  avgSentenceLength: number;
  styleProfile?: string;
}

/**
 * Progress statistics over time
 */
export interface ProgressStats {
  totalSessions: number;
  totalWordsAnalyzed: number;
  avgClarityScore: number;
  avgReadabilityScore: number;
  clarityTrend: 'improving' | 'stable' | 'declining';
  readabilityTrend: 'improving' | 'stable' | 'declining';
  commonIssues: string[];
  recentSessions: WritingSession[];
}

/**
 * In-memory progress tracker (persisted to file on desktop)
 * For privacy, all data stays local
 */
class ProgressTrackerService {
  private sessions: WritingSession[] = [];
  private maxSessions = 100; // Keep last 100 sessions

  /**
   * Record a new writing session
   */
  recordSession(session: Omit<WritingSession, 'id' | 'timestamp'>): WritingSession {
    const newSession: WritingSession = {
      ...session,
      id: this.generateId(),
      timestamp: Date.now(),
    };

    this.sessions.push(newSession);

    // Trim old sessions
    if (this.sessions.length > this.maxSessions) {
      this.sessions = this.sessions.slice(-this.maxSessions);
    }

    logger.debug({ sessionId: newSession.id }, 'Writing session recorded');

    return newSession;
  }

  /**
   * Get progress statistics
   */
  getStats(): ProgressStats {
    if (this.sessions.length === 0) {
      return {
        totalSessions: 0,
        totalWordsAnalyzed: 0,
        avgClarityScore: 0,
        avgReadabilityScore: 0,
        clarityTrend: 'stable',
        readabilityTrend: 'stable',
        commonIssues: [],
        recentSessions: [],
      };
    }

    const totalWordsAnalyzed = this.sessions.reduce((sum, s) => sum + s.wordCount, 0);
    const avgClarityScore = this.sessions.reduce((sum, s) => sum + s.clarityScore, 0) / this.sessions.length;
    const avgReadabilityScore = this.sessions.reduce((sum, s) => sum + s.readabilityScore, 0) / this.sessions.length;

    // Calculate trends (compare last 10 vs previous 10)
    const clarityTrend = this.calculateTrend('clarityScore');
    const readabilityTrend = this.calculateTrend('readabilityScore');

    // Find common issues
    const commonIssues = this.findCommonIssues();

    return {
      totalSessions: this.sessions.length,
      totalWordsAnalyzed,
      avgClarityScore: Math.round(avgClarityScore * 10) / 10,
      avgReadabilityScore: Math.round(avgReadabilityScore * 10) / 10,
      clarityTrend,
      readabilityTrend,
      commonIssues,
      recentSessions: this.sessions.slice(-10).reverse(),
    };
  }

  /**
   * Get sessions within a date range
   */
  getSessionsInRange(startTime: number, endTime: number): WritingSession[] {
    return this.sessions.filter(
      (s) => s.timestamp >= startTime && s.timestamp <= endTime
    );
  }

  /**
   * Clear all progress data
   */
  clearAll(): void {
    this.sessions = [];
    logger.info('Progress data cleared');
  }

  /**
   * Export progress data for backup
   */
  exportData(): { sessions: WritingSession[]; exportedAt: number } {
    return {
      sessions: [...this.sessions],
      exportedAt: Date.now(),
    };
  }

  /**
   * Import progress data from backup
   */
  importData(data: { sessions: WritingSession[] }): void {
    if (!Array.isArray(data.sessions)) {
      throw new Error('Invalid import data');
    }

    // Merge and deduplicate by ID
    const existingIds = new Set(this.sessions.map((s) => s.id));
    const newSessions = data.sessions.filter((s) => !existingIds.has(s.id));

    this.sessions = [...this.sessions, ...newSessions]
      .sort((a, b) => a.timestamp - b.timestamp)
      .slice(-this.maxSessions);

    logger.info({ imported: newSessions.length }, 'Progress data imported');
  }

  /**
   * Calculate trend for a metric
   */
  private calculateTrend(
    metric: 'clarityScore' | 'readabilityScore'
  ): 'improving' | 'stable' | 'declining' {
    if (this.sessions.length < 5) {
      return 'stable';
    }

    const recentCount = Math.min(10, Math.floor(this.sessions.length / 2));
    const recent = this.sessions.slice(-recentCount);
    const previous = this.sessions.slice(-recentCount * 2, -recentCount);

    if (previous.length === 0) {
      return 'stable';
    }

    const recentAvg = recent.reduce((sum, s) => sum + s[metric], 0) / recent.length;
    const previousAvg = previous.reduce((sum, s) => sum + s[metric], 0) / previous.length;

    const change = recentAvg - previousAvg;
    const threshold = 5; // 5 point change threshold

    if (change > threshold) {
      return 'improving';
    } else if (change < -threshold) {
      return 'declining';
    }
    return 'stable';
  }

  /**
   * Find common issues across sessions
   */
  private findCommonIssues(): string[] {
    const issues: string[] = [];

    // Check for consistent passive voice issues
    const avgPassive = this.sessions.reduce((sum, s) => sum + s.passiveVoiceCount, 0) / this.sessions.length;
    if (avgPassive > 2) {
      issues.push('Frequent passive voice usage');
    }

    // Check for long sentences
    const avgSentenceLen = this.sessions.reduce((sum, s) => sum + s.avgSentenceLength, 0) / this.sessions.length;
    if (avgSentenceLen > 25) {
      issues.push('Consistently long sentences');
    }

    // Check for low clarity
    const avgClarity = this.sessions.reduce((sum, s) => sum + s.clarityScore, 0) / this.sessions.length;
    if (avgClarity < 60) {
      issues.push('Clarity needs improvement');
    }

    return issues;
  }

  /**
   * Generate unique session ID
   */
  private generateId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
  }
}

// Singleton instance
export const progressTracker = new ProgressTrackerService();
