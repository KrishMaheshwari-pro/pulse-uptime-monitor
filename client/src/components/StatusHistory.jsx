// A classic uptime "history bar": one slim bar per recent check, oldest on the
// left, newest on the right. Green = up, red = down. Hovering a bar shows the
// status code and response time for that moment.
export default function StatusHistory({ checks = [], max = 40 }) {
  // `checks` arrive newest-first; take the most recent `max`, show oldest→newest.
  const recent = checks.slice(0, max).reverse();

  if (recent.length === 0) return <p className="muted">No checks recorded yet.</p>;

  return (
    <div className="history">
      {recent.map((c, i) => (
        <span
          key={i}
          className={`history__bar history__bar--${c.status}`}
          title={`${c.status} · ${c.statusCode ?? '—'} · ${c.responseTimeMs ?? '—'}ms`}
        />
      ))}
    </div>
  );
}
