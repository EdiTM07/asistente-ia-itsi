import { describe, it, expect } from 'vitest';
import { createSequentialJobQueue } from '../../../src/infrastructure/queue/sequential-job-queue.js';

describe('createSequentialJobQueue', () => {
  it('executes jobs strictly sequentially in FIFO order and continues after a failing job', async () => {
    const queue = createSequentialJobQueue();
    const order = [];
    let active = 0;
    let maxActive = 0;

    queue.enqueue('job-1', async () => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      await new Promise((r) => setTimeout(r, 20));
      order.push('job-1');
      active -= 1;
    });

    queue.enqueue('job-2-fails', async () => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      order.push('job-2');
      active -= 1;
      throw new Error('simulated failure');
    });

    queue.enqueue('job-3', async () => {
      active += 1;
      maxActive = Math.max(maxActive, active);
      order.push('job-3');
      active -= 1;
    });

    await queue.waitForIdle();

    expect(order).toEqual(['job-1', 'job-2', 'job-3']);
    expect(maxActive).toBe(1);
  });
});
