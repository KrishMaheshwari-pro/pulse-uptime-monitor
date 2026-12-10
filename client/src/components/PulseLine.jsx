// An animated EKG / heartbeat line used as the brand mark. The stroke is drawn
// and swept endlessly via the CSS `ekg` keyframes (see index.css).
export default function PulseLine() {
  return (
    <svg className="pulse-line" viewBox="0 0 100 26" preserveAspectRatio="none">
      <path d="M0 13 H30 l4 -9 l5 17 l4 -8 H100" />
    </svg>
  );
}
