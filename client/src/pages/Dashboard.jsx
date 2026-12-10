import { useEffect, useState, useCallback } from 'react';
import { MonitorApi } from '../api/client.js';
import SummaryBar from '../components/SummaryBar.jsx';
import MonitorCard from '../components/MonitorCard.jsx';
import MonitorForm from '../components/MonitorForm.jsx';

export default function Dashboard() {
  const [monitors, setMonitors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  // Fetch the list. Wrapped in useCallback so the polling effect can depend on
  // a stable reference.
  const load = useCallback(async () => {
    try {
      const data = await MonitorApi.list();
      setMonitors(data);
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
  async function handleSaved() { closeForm(); await load(); }
  async function handleToggle(m) { await MonitorApi.toggle(m._id); await load(); }
  async function handleDelete(m) {
    if (!window.confirm(`Delete "${m.name}"? Its check history will be removed too.`)) return;
    await MonitorApi.remove(m._id);
    await load();
  }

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
          <SummaryBar monitors={monitors} />
          <div className="grid">
            {monitors.map((m, i) => (
              <MonitorCard
                key={m._id}
                monitor={m}
                index={i}
                onEdit={openEdit}
                onToggle={handleToggle}
                onDelete={handleDelete}
              />
            ))}
          </div>
        </>
      )}

      {formOpen && <MonitorForm initial={editing} onClose={closeForm} onSaved={handleSaved} />}
    </>
  );
}
