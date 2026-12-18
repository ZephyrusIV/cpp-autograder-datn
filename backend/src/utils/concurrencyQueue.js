export function createConcurrencyQueue(maxConcurrency = 4) {
  const limit = Number.isInteger(maxConcurrency) && maxConcurrency > 0 ? maxConcurrency : 4;
  let activeCount = 0;
  const waiters = [];

  function acquire() {
    if (activeCount < limit) {
      activeCount += 1;
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      waiters.push(resolve);
    });
  }

  function release() {
    if (waiters.length > 0) {
      const next = waiters.shift();
      next();
    } else {
      activeCount = Math.max(0, activeCount - 1);
    }
  }

  async function run(taskFn) {
    await acquire();
    try {
      return await taskFn();
    } finally {
      release();
    }
  }

  function getStats() {
    return {
      active: activeCount,
      queued: waiters.length,
      maxConcurrency: limit,
    };
  }

  return { run, getStats };
}
