// Small display helpers shared across components. Keeping them here means the
// formatting logic lives in one place and every component renders consistently.

/** The effective status of a monitor, accounting for the paused flag. */
export function statusOf(monitor) {
  if (monitor.isPaused) return 'paused';
  return monitor.lastStatus || 'pending';
}

export function formatMs(ms) {
  return ms == null ? '—' : `${ms} ms`;
}

export function formatPercent(p) {
  return p == null ? '—' : `${p}%`;
}

/** Relative time like "just now", "3m ago", "2h ago", else a date. */
export function timeAgo(date) {
  if (!date) return 'never';
  const s = Math.round((Date.now() - new Date(date).getTime()) / 1000);
  if (s < 10) return 'just now';
  if (s < 60) return `${s}s ago`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return new Date(date).toLocaleDateString();
}

/** Human-readable duration between two timestamps (used for incidents). */
export function duration(startIso, endIso) {
  const start = new Date(startIso).getTime();
  const end = endIso ? new Date(endIso).getTime() : Date.now();
  const s = Math.max(0, Math.round((end - start) / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${s % 60}s`;
  const h = Math.floor(m / 60);
  return `${h}h ${m % 60}m`;
}
