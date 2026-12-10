const Monitor = require('../models/Monitor');
const Check = require('../models/Check');
const asyncHandler = require('../utils/asyncHandler');
const { runCheckForMonitor } = require('../services/checkRunner');

const DAY_MS = 24 * 60 * 60 * 1000;

// --- helpers ---------------------------------------------------------------

/**
 * Compute uptime % and average response time for a monitor over a time window.
 * Returns nulls when there are no checks yet, so the UI can show "—".
 */
async function getUptimeStats(monitorId, sinceMs) {
  const since = new Date(Date.now() - sinceMs);
  const checks = await Check.find({ monitor: monitorId, checkedAt: { $gte: since } });

  const total = checks.length;
  const upCount = checks.filter((c) => c.status === 'up').length;

  return {
    checks: total,
    uptimePercent: total === 0 ? null : Math.round((upCount / total) * 1000) / 10, // 1 decimal
    avgResponseTimeMs:
      total === 0
        ? null
        : Math.round(checks.reduce((sum, c) => sum + (c.responseTimeMs || 0), 0) / total),
  };
}

/**
 * The most recent N checks (oldest → newest) as a lightweight series, used to
 * draw the mini "sparkline" on each dashboard card.
 */
async function getSparkline(monitorId, limit = 24) {
  const checks = await Check.find({ monitor: monitorId })
    .sort({ checkedAt: -1 })
    .limit(limit)
    .select('status responseTimeMs -_id')
    .lean();
  return checks.reverse();
}

/**
 * Derive "incidents" (continuous periods of downtime) from a time-ordered
 * (oldest → newest) list of checks. An incident starts on the first "down" and
 * ends on the next "up"; a still-ongoing incident has endedAt = null.
 */
function computeIncidents(checksAsc) {
  const incidents = [];
  let current = null;

  for (const c of checksAsc) {
    if (c.status === 'down') {
      if (!current) current = { startedAt: c.checkedAt, endedAt: null, downChecks: 1 };
      else current.downChecks += 1;
    } else if (current) {
      current.endedAt = c.checkedAt;
      incidents.push(current);
      current = null;
    }
  }
  if (current) incidents.push(current); // ongoing incident

  return incidents.reverse(); // newest first for display
}

// --- controllers -----------------------------------------------------------

/** GET /api/monitors — list all monitors with their 24h stats. */
const listMonitors = asyncHandler(async (req, res) => {
  const monitors = await Monitor.find().sort({ createdAt: -1 }).lean();
  const withStats = await Promise.all(
    monitors.map(async (m) => ({
      ...m,
      stats: await getUptimeStats(m._id, DAY_MS),
      spark: await getSparkline(m._id),
    }))
  );
  res.json(withStats);
});

/** GET /api/monitors/summary — fleet-wide counts + 24h uptime, via aggregation. */
const getSummary = asyncHandler(async (req, res) => {
  // Count monitors by their effective status (a paused monitor overrides up/down).
  const byStatus = await Monitor.aggregate([
    {
      $group: {
        _id: { $cond: [{ $eq: ['$isPaused', true] }, 'paused', '$lastStatus'] },
        count: { $sum: 1 },
      },
    },
  ]);
  const counts = { up: 0, down: 0, paused: 0, pending: 0 };
  byStatus.forEach((g) => {
    if (g._id in counts) counts[g._id] = g.count;
  });

  // Average response time and overall uptime across the last 24h of checks.
  const since = new Date(Date.now() - DAY_MS);
  const [agg] = await Check.aggregate([
    { $match: { checkedAt: { $gte: since } } },
    {
      $group: {
        _id: null,
        avg: { $avg: '$responseTimeMs' },
        up: { $sum: { $cond: [{ $eq: ['$status', 'up'] }, 1, 0] } },
        total: { $sum: 1 },
      },
    },
  ]);

  res.json({
    total: counts.up + counts.down + counts.paused + counts.pending,
    up: counts.up,
    down: counts.down,
    paused: counts.paused,
    pending: counts.pending,
    avgResponseTimeMs: agg?.avg != null ? Math.round(agg.avg) : null,
    overallUptime: agg?.total ? Math.round((agg.up / agg.total) * 1000) / 10 : null,
  });
});

/** POST /api/monitors — create a monitor and immediately run its first check. */
const createMonitor = asyncHandler(async (req, res) => {
  const { name, url, intervalSeconds } = req.body;
  const monitor = await Monitor.create({ name, url, intervalSeconds });

  // Run one check right away so the dashboard isn't stuck on "pending".
  await runCheckForMonitor(monitor).catch(() => {});

  res.status(201).json(monitor);
});

/** POST /api/monitors/:id/check — run a check for this monitor right now. */
const runCheckNow = asyncHandler(async (req, res) => {
  const monitor = await Monitor.findById(req.params.id);
  if (!monitor) return res.status(404).json({ error: 'Monitor not found' });
  await runCheckForMonitor(monitor);
  res.json(monitor);
});

/** GET /api/monitors/:id — full detail: stats, recent checks, incidents. */
const getMonitor = asyncHandler(async (req, res) => {
  const monitor = await Monitor.findById(req.params.id).lean();
  if (!monitor) return res.status(404).json({ error: 'Monitor not found' });

  const recentChecks = await Check.find({ monitor: monitor._id })
    .sort({ checkedAt: -1 })
    .limit(100)
    .lean();

  const checksAsc = [...recentChecks].reverse();

  res.json({
    ...monitor,
    stats: await getUptimeStats(monitor._id, DAY_MS),
    recentChecks, // newest first (good for a table)
    incidents: computeIncidents(checksAsc),
  });
});

/** PUT /api/monitors/:id — update editable fields. */
const updateMonitor = asyncHandler(async (req, res) => {
  const { name, url, intervalSeconds } = req.body;
  const monitor = await Monitor.findByIdAndUpdate(
    req.params.id,
    { name, url, intervalSeconds },
    { new: true, runValidators: true }
  );
  if (!monitor) return res.status(404).json({ error: 'Monitor not found' });
  res.json(monitor);
});

/** PATCH /api/monitors/:id/toggle — pause or resume a monitor. */
const togglePause = asyncHandler(async (req, res) => {
  const monitor = await Monitor.findById(req.params.id);
  if (!monitor) return res.status(404).json({ error: 'Monitor not found' });
  monitor.isPaused = !monitor.isPaused;
  await monitor.save();
  res.json(monitor);
});

/** DELETE /api/monitors/:id — remove a monitor and its check history. */
const deleteMonitor = asyncHandler(async (req, res) => {
  const monitor = await Monitor.findByIdAndDelete(req.params.id);
  if (!monitor) return res.status(404).json({ error: 'Monitor not found' });
  await Check.deleteMany({ monitor: monitor._id });
  res.json({ success: true });
});

module.exports = {
  listMonitors,
  getSummary,
  createMonitor,
  runCheckNow,
  getMonitor,
  updateMonitor,
  togglePause,
  deleteMonitor,
};
