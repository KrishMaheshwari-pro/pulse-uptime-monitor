import { Link } from 'react-router-dom';
import StatusDot from './StatusDot.jsx';
import { statusOf, formatMs, formatPercent, timeAgo } from '../utils/format.js';

// A tiny bar chart of the most recent checks. Bars are scaled to the slowest
// response in the window; a "down" check is drawn full-height in red.
function Sparkline({ data = [] }) {
  if (!data.length) return <div className="sparkline" />;
  const max = Math.max(...data.map((d) => d.responseTimeMs || 0), 1);
  return (
    <div className="sparkline" aria-hidden="true">
      {data.map((d, i) => {
        const height = d.status === 'down' ? 100 : Math.max(8, ((d.responseTimeMs || 0) / max) * 100);
        return (
          <span
            key={i}
            className={`sparkline__bar${d.status === 'down' ? ' sparkline__bar--down' : ''}`}
            style={{ height: `${height}%` }}
          />
        );
      })}
    </div>
  );
}

export default function MonitorCard({ monitor, index = 0, onEdit, onToggle, onCheckNow, onDelete }) {
  const status = statusOf(monitor);
  const stats = monitor.stats || {};

  return (
    // animationDelay staggers each card's entrance for a polished page load.
    <article className="card" style={{ animationDelay: `${index * 60}ms` }}>
      <div className="card__top">
        <div className="card__title">
          <StatusDot status={status} />
          <div style={{ minWidth: 0 }}>
            <Link to={`/monitors/${monitor._id}`} className="card__name">{monitor.name}</Link>
            <div className="card__url">{monitor.url}</div>
          </div>
        </div>
        <span className={`badge badge--${status}`}>{status}</span>
      </div>

      <Sparkline data={monitor.spark} />

      <div className="card__stats">
        <div className="stat">
          <div className="stat__k">Uptime 24h</div>
          <div className="stat__v">{formatPercent(stats.uptimePercent)}</div>
        </div>
        <div className="stat">
          <div className="stat__k">Avg</div>
          <div className="stat__v">{formatMs(stats.avgResponseTimeMs)}</div>
        </div>
        <div className="stat">
          <div className="stat__k">Checked</div>
          <div className="stat__v" style={{ fontSize: 13 }}>{timeAgo(monitor.lastCheckedAt)}</div>
        </div>
      </div>

      <div className="card__actions">
        <Link to={`/monitors/${monitor._id}`} className="btn btn--sm btn--ghost">Details</Link>
        <button className="btn btn--sm btn--ghost" onClick={() => onCheckNow(monitor)}>Check</button>
        <button className="btn btn--sm btn--ghost" onClick={() => onToggle(monitor)}>
          {monitor.isPaused ? 'Resume' : 'Pause'}
        </button>
        <button className="btn btn--sm btn--ghost" onClick={() => onEdit(monitor)}>Edit</button>
        <button
          className="btn btn--sm btn--ghost btn--danger"
          style={{ marginLeft: 'auto' }}
          onClick={() => onDelete(monitor)}
        >
          Delete
        </button>
      </div>
    </article>
  );
}
