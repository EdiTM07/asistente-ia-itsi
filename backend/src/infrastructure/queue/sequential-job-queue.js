/**
 * In-process FIFO sequential job queue.
 * Ensures heavy jobs (such as bulk ingestion / AI embeddings) run strictly one at a time
 * to respect AI provider rate limits. Easily swappable for BullMQ/Redis later.
 * @param {{ logger?: import('pino').Logger }} [deps]
 */
export function createSequentialJobQueue({ logger } = {}) {
  /** @type {Array<{ name: string, run: () => Promise<void> }>} */
  const queue = [];
  let running = false;
  /** @type {Array<() => void>} */
  let idleWaiters = [];

  function notifyIdleIfDone() {
    if (!running && queue.length === 0) {
      const waiters = idleWaiters;
      idleWaiters = [];
      for (const resolve of waiters) {
        resolve();
      }
    }
  }

  async function processNext() {
    if (running) {
      return;
    }
    const job = queue.shift();
    if (!job) {
      notifyIdleIfDone();
      return;
    }

    running = true;
    try {
      await job.run();
    } catch (err) {
      if (logger) {
        logger.error({ err, jobName: job.name }, 'Unhandled error inside sequential job');
      }
    } finally {
      running = false;
      if (queue.length > 0) {
        setImmediate(() => processNext());
      } else {
        notifyIdleIfDone();
      }
    }
  }

  return {
    /**
     * Enqueues a job function to execute sequentially.
     * @param {string} name
     * @param {() => Promise<void>} run
     */
    enqueue(name, run) {
      queue.push({ name, run });
      setImmediate(() => processNext());
    },

    /**
     * Returns current queue depth and active state.
     * @returns {{ pending: number, running: boolean }}
     */
    stats() {
      return { pending: queue.length, running };
    },

    /**
     * Resolves once all currently queued and active jobs finish.
     * @returns {Promise<void>}
     */
    waitForIdle() {
      if (!running && queue.length === 0) {
        return Promise.resolve();
      }
      return new Promise((resolve) => {
        idleWaiters.push(resolve);
      });
    },
  };
}
