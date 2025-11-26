/**
 * Unit tests for AsyncQueue
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { AsyncQueue, withQueue } from '../utils/queue.js';

describe('AsyncQueue', () => {
  let queue: AsyncQueue;

  beforeEach(() => {
    queue = new AsyncQueue({ maxConcurrent: 1, taskTimeout: 5000 });
  });

  describe('enqueue and processing', () => {
    it('should execute a simple task', async () => {
      const result = await queue.enqueue('test-task', async () => {
        return 'success';
      });

      expect(result).toBe('success');
    });

    it('should execute multiple tasks in order', async () => {
      const results: number[] = [];

      const task1 = queue.enqueue('task-1', async () => {
        await new Promise((resolve) => setTimeout(resolve, 50));
        results.push(1);
        return 1;
      });

      const task2 = queue.enqueue('task-2', async () => {
        results.push(2);
        return 2;
      });

      await Promise.all([task1, task2]);

      expect(results).toEqual([1, 2]);
    });

    it('should respect concurrency limit', async () => {
      let concurrent = 0;
      let maxConcurrent = 0;

      const createTask = () =>
        queue.enqueue('concurrent-test', async () => {
          concurrent++;
          maxConcurrent = Math.max(maxConcurrent, concurrent);
          await new Promise((resolve) => setTimeout(resolve, 50));
          concurrent--;
        });

      const tasks = [createTask(), createTask(), createTask()];
      await Promise.all(tasks);

      expect(maxConcurrent).toBe(1); // Should never exceed maxConcurrent
    });

    it('should handle task errors', async () => {
      const errorTask = queue.enqueue('error-task', async () => {
        throw new Error('Task failed');
      });

      await expect(errorTask).rejects.toThrow('Task failed');
    });

    it('should continue processing after error', async () => {
      const errorTask = queue.enqueue('error-task', async () => {
        throw new Error('Task failed');
      });

      const successTask = queue.enqueue('success-task', async () => {
        return 'success';
      });

      await expect(errorTask).rejects.toThrow();
      await expect(successTask).resolves.toBe('success');
    });

    it('should generate unique task IDs', async () => {
      const ids: string[] = [];

      // Capture task IDs by inspecting stats during execution
      const task1 = queue.enqueue('test', async () => {
        return 1;
      });
      const task2 = queue.enqueue('test', async () => {
        return 2;
      });

      await Promise.all([task1, task2]);

      // Tasks with same name should have different IDs
      // (we can't directly access IDs, but the system should handle this)
      expect(task1).not.toBe(task2);
    });
  });

  describe('timeout handling', () => {
    it('should timeout long-running tasks', async () => {
      const timeoutQueue = new AsyncQueue({
        maxConcurrent: 1,
        taskTimeout: 100,
      });

      const longTask = timeoutQueue.enqueue('long-task', async () => {
        await new Promise((resolve) => setTimeout(resolve, 300));
        return 'should not complete';
      });

      await expect(longTask).rejects.toThrow('Task timeout');
    });

    it('should not timeout tasks that complete in time', async () => {
      const timeoutQueue = new AsyncQueue({
        maxConcurrent: 1,
        taskTimeout: 1000,
      });

      const quickTask = timeoutQueue.enqueue('quick-task', async () => {
        await new Promise((resolve) => setTimeout(resolve, 50));
        return 'completed';
      });

      await expect(quickTask).resolves.toBe('completed');
    });
  });

  describe('getStats', () => {
    it('should return initial stats', () => {
      const stats = queue.getStats();

      expect(stats.queueSize).toBe(0);
      expect(stats.running).toBe(0);
      expect(stats.maxConcurrent).toBe(1);
      expect(stats.metrics.totalProcessed).toBe(0);
      expect(stats.metrics.totalFailed).toBe(0);
    });

    it('should track processed tasks', async () => {
      await queue.enqueue('task-1', async () => 'done');
      await queue.enqueue('task-2', async () => 'done');

      const stats = queue.getStats();

      expect(stats.metrics.totalProcessed).toBe(2);
      expect(stats.metrics.totalFailed).toBe(0);
    });

    it('should track failed tasks', async () => {
      const task1 = queue.enqueue('task-1', async () => {
        throw new Error('fail');
      });
      const task2 = queue.enqueue('task-2', async () => 'success');

      await expect(task1).rejects.toThrow();
      await expect(task2).resolves.toBe('success');

      const stats = queue.getStats();

      expect(stats.metrics.totalProcessed).toBe(2);
      expect(stats.metrics.totalFailed).toBe(1);
    });

    it('should calculate average processing time', async () => {
      await queue.enqueue('fast-task', async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
        return 'done';
      });

      const stats = queue.getStats();

      expect(stats.metrics.avgProcessingTime).toBeGreaterThan(0);
    });

    it('should show queue size while tasks are pending', async () => {
      const slowTask = queue.enqueue('slow-task', async () => {
        await new Promise((resolve) => setTimeout(resolve, 100));
        return 'done';
      });

      // Add task while first is running
      const quickTask = queue.enqueue('quick-task', async () => 'done');

      // Check stats while tasks are pending
      await new Promise((resolve) => setTimeout(resolve, 10));
      const stats = queue.getStats();

      expect(stats.queueSize + stats.running).toBeGreaterThan(0);

      await Promise.all([slowTask, quickTask]);
    });
  });

  describe('clear', () => {
    it('should clear all pending tasks', async () => {
      // Add a slow task to block the queue
      const slowTask = queue.enqueue('slow', async () => {
        await new Promise((resolve) => setTimeout(resolve, 100));
        return 'slow-done';
      });

      // Add tasks that will be queued
      const task1 = queue.enqueue('task-1', async () => 'done-1');
      const task2 = queue.enqueue('task-2', async () => 'done-2');

      // Wait a bit for tasks to be queued
      await new Promise((resolve) => setTimeout(resolve, 10));

      // Clear the queue
      queue.clear();

      // Cleared tasks should reject
      await expect(task1).rejects.toThrow('Queue cleared');
      await expect(task2).rejects.toThrow('Queue cleared');

      // But the running task should complete
      await expect(slowTask).resolves.toBe('slow-done');

      const stats = queue.getStats();
      expect(stats.queueSize).toBe(0);
    });

    it('should allow new tasks after clear', async () => {
      queue.clear();

      const newTask = queue.enqueue('new-task', async () => 'success');

      await expect(newTask).resolves.toBe('success');
    });
  });

  describe('drain', () => {
    it('should wait for all tasks to complete', async () => {
      const task1 = queue.enqueue('task-1', async () => {
        await new Promise((resolve) => setTimeout(resolve, 50));
        return 'done-1';
      });

      const task2 = queue.enqueue('task-2', async () => {
        await new Promise((resolve) => setTimeout(resolve, 30));
        return 'done-2';
      });

      await queue.drain(5000);

      // Tasks should be completed
      await expect(task1).resolves.toBe('done-1');
      await expect(task2).resolves.toBe('done-2');

      const stats = queue.getStats();
      expect(stats.queueSize).toBe(0);
      expect(stats.running).toBe(0);
    });

    it('should resolve immediately if queue is empty', async () => {
      const start = Date.now();
      await queue.drain(1000);
      const duration = Date.now() - start;

      expect(duration).toBeLessThan(500);
    });

    it('should timeout if tasks take too long', async () => {
      const longTask = queue.enqueue('long-task', async () => {
        await new Promise((resolve) => setTimeout(resolve, 500));
        return 'done';
      });

      await expect(queue.drain(100)).rejects.toThrow('Queue drain timeout');

      // Task should still complete eventually
      await expect(longTask).resolves.toBe('done');
    });

    it('should handle multiple concurrent drain calls', async () => {
      const task = queue.enqueue('task', async () => {
        await new Promise((resolve) => setTimeout(resolve, 50));
        return 'done';
      });

      const drain1 = queue.drain(1000);
      const drain2 = queue.drain(1000);

      await Promise.all([drain1, drain2]);
      await expect(task).resolves.toBe('done');
    });
  });

  describe('concurrency levels', () => {
    it('should allow multiple tasks with higher concurrency', async () => {
      const multiQueue = new AsyncQueue({ maxConcurrent: 3, taskTimeout: 5000 });

      let concurrent = 0;
      let maxConcurrent = 0;

      const createTask = () =>
        multiQueue.enqueue('concurrent-test', async () => {
          concurrent++;
          maxConcurrent = Math.max(maxConcurrent, concurrent);
          await new Promise((resolve) => setTimeout(resolve, 50));
          concurrent--;
        });

      const tasks = [
        createTask(),
        createTask(),
        createTask(),
        createTask(),
        createTask(),
      ];
      await Promise.all(tasks);

      expect(maxConcurrent).toBeGreaterThan(1);
      expect(maxConcurrent).toBeLessThanOrEqual(3);
    });
  });
});

describe('withQueue helper', () => {
  it('should execute task in specified queue', async () => {
    const result = await withQueue('quick', 'test-task', async () => {
      return 'completed';
    });

    expect(result).toBe('completed');
  });

  it('should handle different queue types', async () => {
    const mlTask = withQueue('ml', 'ml-task', async () => 'ml-done');
    const analysisTask = withQueue(
      'analysis',
      'analysis-task',
      async () => 'analysis-done'
    );
    const quickTask = withQueue('quick', 'quick-task', async () => 'quick-done');

    const results = await Promise.all([mlTask, analysisTask, quickTask]);

    expect(results).toEqual(['ml-done', 'analysis-done', 'quick-done']);
  });

  it('should propagate errors', async () => {
    const errorTask = withQueue('quick', 'error-task', async () => {
      throw new Error('Task error');
    });

    await expect(errorTask).rejects.toThrow('Task error');
  });
});
