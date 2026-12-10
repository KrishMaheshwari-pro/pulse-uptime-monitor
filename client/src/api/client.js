import axios from 'axios';

// All requests target the Express API. In development Vite proxies "/api" to
// http://localhost:5000 (see vite.config.js), so a relative baseURL works both
// in dev and when the frontend is served from the same origin in production.
const api = axios.create({ baseURL: '/api' });

// A thin, named wrapper around each endpoint keeps components clean and makes
// the full API surface easy to see in one place.
export const MonitorApi = {
  list: () => api.get('/monitors').then((r) => r.data),
  summary: () => api.get('/monitors/summary').then((r) => r.data),
  get: (id) => api.get(`/monitors/${id}`).then((r) => r.data),
  create: (data) => api.post('/monitors', data).then((r) => r.data),
  update: (id, data) => api.put(`/monitors/${id}`, data).then((r) => r.data),
  checkNow: (id) => api.post(`/monitors/${id}/check`).then((r) => r.data),
  toggle: (id) => api.patch(`/monitors/${id}/toggle`).then((r) => r.data),
  remove: (id) => api.delete(`/monitors/${id}`).then((r) => r.data),
};

export default api;
