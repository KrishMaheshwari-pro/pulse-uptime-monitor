import { describe, it, expect } from 'vitest';
import { statusOf, formatMs, formatPercent, timeAgo, duration } from './format.js';

describe('format helpers', () => {
  it('statusOf returns "paused" when the monitor is paused', () => {
    expect(statusOf({ isPaused: true, lastStatus: 'up' })).toBe('paused');
  });

  it('statusOf falls back to lastStatus, then "pending"', () => {
    expect(statusOf({ isPaused: false, lastStatus: 'down' })).toBe('down');
    expect(statusOf({})).toBe('pending');
  });

  it('formatMs and formatPercent handle null with an em dash', () => {
    expect(formatMs(null)).toBe('—');
    expect(formatMs(123)).toBe('123 ms');
    expect(formatPercent(null)).toBe('—');
    expect(formatPercent(99.9)).toBe('99.9%');
  });

  it('timeAgo returns "never" for a null date', () => {
    expect(timeAgo(null)).toBe('never');
  });

  it('duration formats seconds and minutes', () => {
    const start = '2026-01-01T00:00:00.000Z';
    expect(duration(start, '2026-01-01T00:00:45.000Z')).toBe('45s');
    expect(duration(start, '2026-01-01T00:02:05.000Z')).toBe('2m 5s');
  });
});
