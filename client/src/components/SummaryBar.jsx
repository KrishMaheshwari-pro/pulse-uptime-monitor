import { statusOf } from '../utils/format.js';

// Four at-a-glance tiles summarising the whole fleet of monitors.
export default function SummaryBar({ monitors }) {
  const total = monitors.length;
  const up = monitors.filter((m) => statusOf(m) === 'up').length;
  const down = monitors.filter((m) => statusOf(m) === 'down').length;
  const paused = monitors.filter((m) => statusOf(m) === 'paused').length;

  // Average response time across monitors that have a recent reading.
  const withResp = monitors.filter((m) => m.stats?.avgResponseTimeMs != null);
  const avgResp =
    withResp.length === 0
      ? null
      : Math.round(
          withResp.reduce((s, m) => s + m.stats.avgResponseTimeMs, 0) / withResp.length
        );

  return (
    <div className="summary">
      <div className="tile">
        <div className="tile__label">Monitors</div>
        <div className="tile__value">{total}</div>
      </div>
      <div className="tile tile--up">
        <div className="tile__label">Up</div>
        <div className="tile__value">{up}</div>
      </div>
      <div className="tile tile--down">
        <div className="tile__label">Down</div>
        <div className="tile__value">{down}</div>
      </div>
      <div className="tile">
        <div className="tile__label">Avg response</div>
        <div className="tile__value">
          {avgResp == null ? '—' : avgResp}
          {avgResp != null && <small> ms</small>}
        </div>
      </div>
    </div>
  );
}
