const axios = require('axios');
const Check = require('../models/Check');

/**
 * Ping a single URL and return a structured result.
 *
 * This function NEVER throws — a dead host or a timeout is a normal "down"
 * result, not a program error. That is what makes the monitor robust: one
 * unreachable site can't crash the server.
 */
async function performCheck(url) {
  const start = Date.now();
  try {
    const response = await axios.get(url, {
      timeout: 10000, // 10s — a site that takes longer counts as down
      validateStatus: () => true, // we decide up/down ourselves (below)
      // Identify ourselves politely to the target server.
      headers: { 'User-Agent': 'PulseUptimeMonitor/1.0' },
    });

    const responseTimeMs = Date.now() - start;
    // 2xx and 3xx mean the server answered healthily; 4xx/5xx mean "down".
    const isUp = response.status >= 200 && response.status < 400;

    return {
      status: isUp ? 'up' : 'down',
      statusCode: response.status,
      responseTimeMs,
      error: isUp ? null : `HTTP ${response.status}`,
    };
  } catch (err) {
    // Network error, DNS failure, timeout, etc. → down, with a reason.
    return {
      status: 'down',
      statusCode: null,
      responseTimeMs: Date.now() - start,
      error: err.code || err.message || 'Request failed',
    };
  }
}

/**
 * Run a check for a given Monitor document: ping it, save a Check record, and
 * update the monitor's denormalised "latest check" snapshot.
 */
async function runCheckForMonitor(monitor) {
  const result = await performCheck(monitor.url);

  await Check.create({
    monitor: monitor._id,
    status: result.status,
    statusCode: result.statusCode,
    responseTimeMs: result.responseTimeMs,
    error: result.error,
  });

  monitor.lastStatus = result.status;
  monitor.lastCheckedAt = new Date();
  monitor.lastResponseTimeMs = result.responseTimeMs;
  await monitor.save();

  return result;
}

module.exports = { performCheck, runCheckForMonitor };
