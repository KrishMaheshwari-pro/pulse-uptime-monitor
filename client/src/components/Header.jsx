import { Link } from 'react-router-dom';
import PulseLine from './PulseLine.jsx';

// Sticky top bar: the Pulse brand (with its animated heartbeat mark) on the
// left, and a decorative "live" indicator on the right.
export default function Header() {
  return (
    <header className="header">
      <div className="container header__inner">
        <Link to="/" className="brand">
          <span className="brand__mark">
            <PulseLine />
          </span>
          <span className="brand__name">Pulse</span>
          <span className="brand__tag">uptime monitor</span>
        </Link>
        <div className="header__status">
          <span className="status-dot status-dot--up" style={{ width: 8, height: 8 }} />
          <span className="mono">live</span>
        </div>
      </div>
    </header>
  );
}
