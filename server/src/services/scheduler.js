const cron = require('node-cron');
const Monitor = require('../models/Monitor');
const { runCheckForMonitor } = require('./checkRunner');

let task; // the running cron task, so we can stop it later

/**
 * One scheduler "tick": find every monitor that is DUE for a check and run it.
 *
 * A monitor is due when it isn't paused AND enough time has passed since its
 * last check (based on that monitor's own intervalSeconds). Running a single
 * frequent tick that checks "who is due" is simpler and more robust than
 * juggling one timer per monitor.
 */
async function tick() {
  const now = Date.now();
  const monitors = await Monitor.find({ isPaused: false });

  const due = monitors.filter((m) => {
    if (!m.lastCheckedAt) return true; // never checked → check now
    const elapsedMs = now - new Date(m.lastCheckedAt).getTime();
    return elapsedMs >= m.intervalSeconds * 1000;
  });

  // Run due checks in parallel, but isolate failures so one problem monitor
  // can never stop the others from being checked.
  await Promise.all(
    due.map((m) =>
      runCheckForMonitor(m).catch((err) =>
        console.error(`[scheduler] check failed for "${m.name}":`, err.message)
      )
    )
  );
}

/** Start the background watcher: run tick() every 10 seconds. */
function startScheduler() {
  // 6-field cron ("*/10 * * * * *") includes a seconds field → every 10s.
  task = cron.schedule('*/10 * * * * *', () => {
    tick().catch((err) => console.error('[scheduler] tick error:', err.message));
  });
  console.log('[scheduler] started — checking due monitors every 10 seconds');
}

/** Stop the background watcher (used in tests and on shutdown). */
function stopScheduler() {
  if (task) task.stop();
}

module.exports = { startScheduler, stopScheduler, tick };
