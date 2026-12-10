import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import Header from './components/Header.jsx';
import Dashboard from './pages/Dashboard.jsx';

// Lazy-load the detail page so the heavy charting library (Recharts) is split
// into its own bundle and only downloaded when a user actually opens a monitor.
const MonitorDetail = lazy(() => import('./pages/MonitorDetail.jsx'));

// Top-level layout: an atmospheric background, the header, and the routed page.
export default function App() {
  return (
    <div className="app">
      <div className="bg-atmosphere" aria-hidden="true" />
      <Header />
      <main className="container page">
        <Suspense fallback={<div className="state"><div className="spin" />Loading…</div>}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/monitors/:id" element={<MonitorDetail />} />
          </Routes>
        </Suspense>
      </main>
    </div>
  );
}
