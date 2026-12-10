import { useEffect, useState, useCallback } from 'react';
import { MonitorApi } from '../api/client.js';
import { useToast } from '../components/Toast.jsx';
import StatusBanner from '../components/StatusBanner.jsx';
import SummaryBar from '../components/SummaryBar.jsx';
import MonitorCard from '../components/MonitorCard.jsx';
import MonitorForm from '../components/MonitorForm.jsx';
import { statusOf } from '../utils/format.js';

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'up', label: 'Up' },
  { key: 'down', label: 'Down' },
  { key: 'paused', label: 'Paused' },
];

// Sort order that surfaces problems first: down → pending → paused → up.
const STATUS_ORDER = { down: 0, pending: 1, paused: 2, up: 3 };

export default function Dashboard() {
  const notify = useToast();
  const [monitors, setMonitors] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');

  // Fetch the list and the fleet summary together.
  const load = useCallback(async () => {
    try {
      const [list, sum] = await Promise.all([MonitorApi.list(), MonitorApi.summary()]);
      setMonitors(list);
      setSummary(sum);
      setError(null);
    } catch {
      setError('Could not reach the Pulse API. Make sure the backend is running on port 5000.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Load immediately, then poll every 10s so the board reflects new checks.
  useEffect(() => {
    load();
    const id = setInterval(load, 10000);
    return () => clearInterval(id);
  }, [load]);

  function openCreate() { setEditing(null); setFormOpen(true); }
  function openEdit(m) { setEditing(m); setFormOpen(true); }
  function closeForm() { setFormOpen(false); setEditing(null); }

  async function handleSaved(verb) {
    closeForm();
    await load();
    notify(`Monitor ${verb}`, 'success');
  }

  async function handleToggle(m) {
    const updated = await MonitorApi.toggle(m._id);
    await load();
    notify(updated.isPaused ? `Paused "${m.name}"` : `Resumed "${m.name}"`, 'info');
  }

  async function handleCheckNow(m) {
    notify(`Checking "${m.name}"…`, 'info');
    const res = await MonitorApi.checkNow(m._id);
    await load();
    notify(`"${m.name}" is ${res.lastStatus}`, res.lastStatus === 'up' ? 'success' : 'error');
  }

  async function handleDelete(m) {
    if (!window.confirm(`Delete "${m.name}"? Its check history will be removed too.`)) return;
    await MonitorApi.remove(m._id);
    await load();
    notify(`Deleted "${m.name}"`, 'info');
  }

  // Apply the status filter and search box, then sort problems to the top.
  const visible = monitors
    .filter((m) => (filter === 'all' ? true : statusOf(m) === filter))
    .filter((m) => {
      const q = query.trim().toLowerCase();
      return !q || m.name.toLowerCase().includes(q) || m.url.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      const byStatus = STATUS_ORDER[statusOf(a)] - STATUS_ORDER[statusOf(b)];
      return byStatus !== 0 ? byStatus : a.name.localeCompare(b.name);
    });

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Monitors</h1>
          <p>Live status of everything you're watching.</p>
        </div>
        <button className="btn btn--primary" onClick={openCreate}>+ New monitor</button>
      </div>

      {loading ? (
        <div className="state"><div className="spin" />Loading monitors…</div>
      ) : error ? (
        <div className="state state--error">{error}</div>
      ) : monitors.length === 0 ? (
        <div className="state">
          <h3>No monitors yet</h3>
          <p>Add your first website or API endpoint to start watching it.</p>
          <br />
          <button className="btn btn--primary" onClick={openCreate}>+ Add a monitor</button>
        </div>
      ) : (
        <>
          <StatusBanner summary={summary} />
          <SummaryBar monitors={monitors} />

          <div className="toolbar">
            <div className="tabs">
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  className={`tab${filter === f.key ? ' tab--active' : ''}`}
                  onClick={() => setFilter(f.key)}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <input
              className="search"
              placeholder="Search by name or URL…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          {visible.length === 0 ? (
            <div className="state">No monitors match this view.</div>
          ) : (
            <div className="grid">
              {visible.map((m, i) => (
                <MonitorCard
                  key={m._id}
                  monitor={m}
                  index={i}
                  onEdit={openEdit}
                  onToggle={handleToggle}
                  onCheckNow={handleCheckNow}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          )}
        </>
      )}

      {formOpen && <MonitorForm initial={editing} onClose={closeForm} onSaved={handleSaved} />}
    </>
  );
}
