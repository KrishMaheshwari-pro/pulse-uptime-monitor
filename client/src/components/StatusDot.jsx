// A small coloured dot. For "up" monitors it visually pulses (via CSS), which
// gives the dashboard its living "heartbeat" feel.
export default function StatusDot({ status, size = 10 }) {
  return (
    <span
      className={`status-dot status-dot--${status}`}
      style={{ width: size, height: size }}
      title={status}
    />
  );
}
