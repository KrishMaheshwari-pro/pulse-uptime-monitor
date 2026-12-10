import { formatPercent } from '../utils/format.js';

// A prominent "are we OK right now?" headline for the top of the dashboard.
// Green when nothing is down, red otherwise — the first thing you want to see.
export default function StatusBanner({ summary }) {
  if (!summary || summary.total === 0) return null;

  const allGood = summary.down === 0;
  const state = allGood ? 'up' : 'down';
  const headline = allGood
    ? 'All systems operational'
    : `${summary.down} monitor${summary.down > 1 ? 's' : ''} down`;

  return (
    <div className={`banner banner--${state}`}>
      <span className={`status-dot status-dot--${state}`} style={{ width: 14, height: 14 }} />
      <div className="banner__text">
        <div className="banner__headline">{headline}</div>
        <div className="banner__sub">
          {summary.up}/{summary.total} up · {summary.paused} paused · last 24h
        </div>
      </div>
      <div className="banner__metric">
        <div className="banner__metric-v">{formatPercent(summary.overallUptime)}</div>
        <div className="banner__metric-k">uptime 24h</div>
      </div>
    </div>
  );
}
