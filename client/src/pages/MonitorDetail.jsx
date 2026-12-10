import { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import { MonitorApi } from '../api/client.js';
import { useToast } from '../components/Toast.jsx';
import StatusDot from '../components/StatusDot.jsx';
import StatusHistory from '../components/StatusHistory.jsx';
import { statusOf, formatMs, formatPercent, timeAgo, duration } from '../utils/format.js';

export default function MonitorDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const notify = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const d = await MonitorApi.get(id);
      setData(d);
      setError(null);
    } catch {
      setError('Could not load this monitor.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, [load]);

  if (loading) return <div className="state"><div className="spin" />Loading…</div>;
  if (error) return <div className="state state--error">{error}</div>;
  if (!data) return null;

  const status = statusOf(data);

  // recentChecks come newest-first; reverse for a left-to-right time axis.
  const chartData = [...(data.recentChecks || [])].reverse().map((c) => ({
    time: new Date(c.checkedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    ms: c.responseTimeMs,
  }));

  async function handleCheckNow() {
    setBusy(true);
    notify('Running a check…', 'info');
    try {
      const res = await MonitorApi.checkNow(id);
      await load();
      notify(`${res.name} is ${res.lastStatus}`, res.lastStatus === 'up' ? 'success' : 'error');
    } finally {
      setBusy(false);
    }
  }

  async function handleToggle() {
    const res = await MonitorApi.toggle(id);
    await load();
    notify(res.isPaused ? 'Monitor paused' : 'Monitor resumed', 'info');
  }

  async function handleDelete() {
    if (!window.confirm(`Delete "${data.name}"?`)) return;
    await MonitorApi.remove(id);
    notify(`Deleted "${data.name}"`, 'info');
    navigate('/');
  }

  return (
    <>
      <Link to="/" className="back-link">← Back to dashboard</Link>

      <div className="detail-head">
        <StatusDot status={status} size={14} />
        <h1>{data.name}</h1>
        <span className={`badge badge--${status}`}>{status}</span>
        <div className="detail-actions">
          <button className="btn btn--sm" onClick={handleCheckNow} disabled={busy}>
            {busy ? 'Checking…' : 'Check now'}
          </button>
          <button className="btn btn--sm btn--ghost" onClick={handleToggle}>
            {data.isPaused ? 'Resume' : 'Pause'}
          </button>
          <button className="btn btn--sm btn--ghost btn--danger" onClick={handleDelete}>Delete</button>
        </div>
      </div>
      <div className="detail-url">{data.url}</div>

      <div className="summary">
        <div className="tile">
          <div className="tile__label">Uptime 24h</div>
          <div className="tile__value">{formatPercent(data.stats?.uptimePercent)}</div>
        </div>
        <div className="tile">
          <div className="tile__label">Avg response</div>
          <div className="tile__value">
            {data.stats?.avgResponseTimeMs ?? '—'}
            {data.stats?.avgResponseTimeMs != null && <small> ms</small>}
          </div>
        </div>
        <div className="tile">
          <div className="tile__label">Checks 24h</div>
          <div className="tile__value">{data.stats?.checks ?? 0}</div>
        </div>
        <div className="tile">
          <div className="tile__label">Last checked</div>
          <div className="tile__value" style={{ fontSize: 20 }}>{timeAgo(data.lastCheckedAt)}</div>
        </div>
      </div>

      <div className="panel">
        <h3>
          Status history
          <span className="muted" style={{ fontWeight: 400, fontSize: 13 }}> · last 40 checks</span>
        </h3>
        <StatusHistory checks={data.recentChecks} max={40} />
      </div>

      <div className="panel">
        <h3>Response time</h3>
        {chartData.length === 0 ? (
          <p className="muted">No checks recorded yet.</p>
        ) : (
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 12, left: 6, bottom: 0 }}>
                <defs>
                  <linearGradient id="respGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#35e39a" stopOpacity={0.5} />
                    <stop offset="100%" stopColor="#35e39a" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
                <XAxis dataKey="time" tick={{ fill: '#5b6178', fontSize: 11 }} minTickGap={40} />
                <YAxis
                  tick={{ fill: '#5b6178', fontSize: 11 }}
                  width={56}
                  tickFormatter={(v) => `${v}ms`}
                />
                <Tooltip
                  contentStyle={{
                    background: '#161b2b', border: '1px solid rgba(255,255,255,0.14)',
                    borderRadius: 10, color: '#e8ebf3',
                  }}
                />
                <Area type="monotone" dataKey="ms" stroke="#35e39a" strokeWidth={2} fill="url(#respGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      <div className="panel">
        <h3>Incidents</h3>
        {(!data.incidents || data.incidents.length === 0) ? (
          <p className="muted">No downtime recorded. 🎉</p>
        ) : (
          <div className="timeline">
            {data.incidents.map((inc, i) => (
              <div key={i} className={`incident${inc.endedAt ? '' : ' incident--ongoing'}`}>
                <span className="incident__dot" />
                <span className="incident__text">
                  <b>{inc.endedAt ? 'Downtime' : 'Ongoing downtime'}</b> · lasted {duration(inc.startedAt, inc.endedAt)}
                </span>
                <span className="incident__time">{new Date(inc.startedAt).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="panel">
        <h3>Recent checks</h3>
        <table className="checks-table">
          <thead>
            <tr><th>Status</th><th>Code</th><th>Response</th><th>When</th></tr>
          </thead>
          <tbody>
            {(data.recentChecks || []).slice(0, 15).map((c) => (
              <tr key={c._id}>
                <td><span className="dot-inline"><StatusDot status={c.status} size={8} />{c.status}</span></td>
                <td>{c.statusCode ?? '—'}</td>
                <td>{formatMs(c.responseTimeMs)}</td>
                <td>{timeAgo(c.checkedAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
