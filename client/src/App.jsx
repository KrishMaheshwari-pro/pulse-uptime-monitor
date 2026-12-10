import { Routes, Route } from 'react-router-dom';
import Header from './components/Header.jsx';
import Dashboard from './pages/Dashboard.jsx';
import MonitorDetail from './pages/MonitorDetail.jsx';

// Top-level layout: an atmospheric background, the header, and the routed page.
export default function App() {
  return (
    <div className="app">
      <div className="bg-atmosphere" aria-hidden="true" />
      <Header />
      <main className="container page">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/monitors/:id" element={<MonitorDetail />} />
        </Routes>
      </main>
    </div>
  );
}
