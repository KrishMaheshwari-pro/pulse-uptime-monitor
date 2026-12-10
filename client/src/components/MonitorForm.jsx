import { useState } from 'react';
import { MonitorApi } from '../api/client.js';

const INTERVALS = [
  { label: 'Every 10 seconds', value: 10 },
  { label: 'Every 30 seconds', value: 30 },
  { label: 'Every minute', value: 60 },
  { label: 'Every 5 minutes', value: 300 },
  { label: 'Every 15 minutes', value: 900 },
];

// A modal form for creating OR editing a monitor. It validates on the client
// for instant feedback, and also surfaces the server's validation messages so
// the two layers of validation stay visible and consistent.
export default function MonitorForm({ initial, onClose, onSaved }) {
  const isEdit = Boolean(initial);
  const [name, setName] = useState(initial?.name || '');
  const [url, setUrl] = useState(initial?.url || '');
  const [intervalSeconds, setIntervalSeconds] = useState(initial?.intervalSeconds || 60);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null);
  const [saving, setSaving] = useState(false);

  function validate() {
    const e = {};
    if (!name.trim()) e.name = 'Give your monitor a name.';
    if (!url.trim()) e.url = 'A URL is required.';
    else if (!/^https?:\/\/.+/i.test(url.trim())) e.url = 'URL must start with http:// or https://';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    setServerError(null);
    if (!validate()) return;

    setSaving(true);
    try {
      const payload = { name: name.trim(), url: url.trim(), intervalSeconds: Number(intervalSeconds) };
      if (isEdit) await MonitorApi.update(initial._id, payload);
      else await MonitorApi.create(payload);
      onSaved(isEdit ? 'updated' : 'created');
    } catch (err) {
      const details = err.response?.data?.details;
      if (details) {
        const mapped = {};
        details.forEach((d) => { mapped[d.field] = d.message; });
        setErrors(mapped);
      } else {
        setServerError(err.response?.data?.error || 'Something went wrong. Is the server running?');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      {/* stopPropagation keeps clicks inside the card from closing the modal */}
      <form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={handleSubmit}>
        <h2>{isEdit ? 'Edit monitor' : 'New monitor'}</h2>
        <p className="sub">
          {isEdit ? 'Update how this endpoint is watched.' : 'Add a website or API endpoint to watch.'}
        </p>

        <div className={`field${errors.name ? ' field--error' : ''}`}>
          <label>Name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="My API" maxLength={100} />
          {errors.name && <div className="field__error">{errors.name}</div>}
        </div>

        <div className={`field${errors.url ? ' field--error' : ''}`}>
          <label>URL</label>
          <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com/health" />
          {errors.url && <div className="field__error">{errors.url}</div>}
        </div>

        <div className="field">
          <label>Check interval</label>
          <select value={intervalSeconds} onChange={(e) => setIntervalSeconds(e.target.value)}>
            {INTERVALS.map((o) => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>

        {serverError && <div className="field__error">{serverError}</div>}

        <div className="modal__actions">
          <button type="button" className="btn btn--ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn btn--primary" disabled={saving}>
            {saving ? 'Saving…' : isEdit ? 'Save changes' : 'Create monitor'}
          </button>
        </div>
      </form>
    </div>
  );
}
