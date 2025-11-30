/**
 * Async Queue for Managing CPU-Intensive AI Tasks
 *
 * Prevents overloading CPU by processing one task at a time
 * with configurable concurrency limits.
 */

import { logger } from './logger.js';
import { config } from '../config/index.js';

interface QueueTask<T> {
  id: string;
  fn: () => Promise<T>;
  resolve: (value: T) => void;
  reject: (error: Error) => void;
  timestamp: number;
}

export class AsyncQueue {
  private queue: QueueTask<any>[] = [];
  private running = 0;
  private maxConcurrent: number;
  private taskTimeout: number;
  private metrics = {
    totalProcessed: 0,
    totalFailed: 0,
    avgProcessingTime: 0,
  };

  constructor(options: { maxConcurrent?: number; taskTimeout?: number } = {}) {
    this.maxConcurrent = options.maxConcurrent || 1; // Default: 1 task at a time
    this.taskTimeout = options.taskTimeout || 30000; // 30s timeout
  }

  /**
   * Add a task to the queue
   */
  async enqueue<T>(taskName: string, fn: () => Promise<T>): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const task: QueueTask<T> = {
        id: `${taskName}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        fn,
        resolve,
        reject,
        timestamp: Date.now(),
      };

      this.queue.push(task);

      logger.debug(`Task ${task.id} queued. Queue size: ${this.queue.length}`);

      this.processNext();
    });
  }

  /**
   * Process the next task in the queue
   */
  private async processNext(): Promise<void> {
    if (this.running >= this.maxConcurrent || this.queue.length === 0) {
      return;
    }

    const task = this.queue.shift();
    if (!task) return;

    this.running++;
    const startTime = Date.now();

    logger.debug(
      `Processing task ${task.id}. Running: ${this.running}/${this.maxConcurrent}`
    );

    try {
      // Execute task with timeout
      const result = await this.executeWithTimeout(task.fn, this.taskTimeout);

      const duration = Date.now() - startTime;
      this.updateMetrics(duration, false);

      logger.debug(`Task ${task.id} completed in ${duration}ms`);

      task.resolve(result);
    } catch (error) {
      const duration = Date.now() - startTime;
      this.updateMetrics(duration, true);

      logger.error(`Task ${task.id} failed after ${duration}ms:`, error);

      task.reject(
        error instanceof Error ? error : new Error('Task execution failed')
      );
    } finally {
      this.running--;
      // Process next task
      this.processNext();
    }
  }

  /**
   * Execute a function with timeout
   */
  private async executeWithTimeout<T>(
    fn: () => Promise<T>,
    timeout: number
  ): Promise<T> {
    return Promise.race([
      fn(),
      new Promise<T>((_, reject) =>
        setTimeout(() => reject(new Error('Task timeout')), timeout)
      ),
    ]);
  }

  /**
   * Update processing metrics
   */
  private updateMetrics(duration: number, failed: boolean): void {
    this.metrics.totalProcessed++;
    if (failed) {
      this.metrics.totalFailed++;
    }

    // Update rolling average
    this.metrics.avgProcessingTime =
      (this.metrics.avgProcessingTime * (this.metrics.totalProcessed - 1) +
        duration) /
      this.metrics.totalProcessed;
  }

  /**
   * Get queue statistics
   */
  getStats() {
    return {
      queueSize: this.queue.length,
      running: this.running,
      maxConcurrent: this.maxConcurrent,
      metrics: { ...this.metrics },
    };
  }

  /**
   * Get queue position for a specific task ID
   * Returns -1 if task not found
   */
  getPosition(taskId: string): number {
    return this.queue.findIndex((task) => task.id === taskId);
  }

  /**
   * Get estimated wait time in milliseconds
   * Based on average processing time and queue position
   */
  getEstimatedWaitTime(position: number): number {
    if (position < 0) return 0;

    const avgTime = this.metrics.avgProcessingTime || 1000; // Default to 1s if no data
    const tasksAhead = position + this.running;

    return avgTime * Math.ceil(tasksAhead / this.maxConcurrent);
  }

  /**
   * Clear the queue
   */
  clear(): void {
    this.queue.forEach((task) => {
      task.reject(new Error('Queue cleared'));
    });
    this.queue = [];
  }

  /**
   * Wait for all running tasks to complete
   * Returns a promise that resolves when queue is empty and no tasks are running
   */
  async drain(timeout: number = 30000): Promise<void> {
    const startTime = Date.now();

    return new Promise((resolve, reject) => {
      const checkInterval = setInterval(() => {
        // Check if queue is empty and no tasks running
        if (this.queue.length === 0 && this.running === 0) {
          clearInterval(checkInterval);
          logger.info('Queue drained successfully');
          resolve();
          return;
        }

        // Check timeout
        if (Date.now() - startTime > timeout) {
          clearInterval(checkInterval);
          reject(
            new Error(
              `Queue drain timeout. ${this.queue.length} tasks pending, ${this.running} running`
            )
          );
        }
      }, 100);
    });
  }
}

/**
 * Global queues for different task types
 * Separate queues allow independent concurrency control
 */
export const queues = {
  // Heavy ML tasks (classification, generation) - run one at a time
  ml: new AsyncQueue({
    maxConcurrent: config.queue.ml.maxConcurrent,
    taskTimeout: config.queue.ml.taskTimeout,
  }),

  // Lighter tasks (embeddings, analysis) - allow 2 concurrent
  analysis: new AsyncQueue({
    maxConcurrent: config.queue.analysis.maxConcurrent,
    taskTimeout: config.queue.analysis.taskTimeout,
  }),

  // Quick tasks (readability, validation) - allow 3 concurrent
  quick: new AsyncQueue({
    maxConcurrent: config.queue.quick.maxConcurrent,
    taskTimeout: config.queue.quick.taskTimeout,
  }),
};

/**
 * Helper to wrap a function with queue management
 */
export function withQueue<T>(
  queueType: keyof typeof queues,
  taskName: string,
  fn: () => Promise<T>
): Promise<T> {
  return queues[queueType].enqueue(taskName, fn);
}
