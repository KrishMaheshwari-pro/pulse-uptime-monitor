// We mock axios so the "check runner" never makes a real network request.
// This keeps the tests fast and deterministic — they assert our logic, not the
// availability of some external website.
jest.mock('axios');
const axios = require('axios');

const request = require('supertest');
const createApp = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const Monitor = require('../src/models/Monitor');
const Check = require('../src/models/Check');

let app;

// Spinning up the in-memory MongoDB can take more than Jest's default 5s, so
// give the setup/teardown hooks a generous timeout.
jest.setTimeout(60000);

beforeAll(async () => {
  await connectDB(); // no MONGO_URI in tests → temporary in-memory MongoDB
  app = createApp();
}, 60000);

beforeEach(() => {
  // Default: pretend every request succeeds with HTTP 200 ("up").
  axios.get.mockResolvedValue({ status: 200 });
});

afterEach(async () => {
  await Monitor.deleteMany({});
  await Check.deleteMany({});
  jest.clearAllMocks();
});

afterAll(async () => {
  await disconnectDB();
});

describe('Pulse Monitor API', () => {
  test('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  test('POST /api/monitors creates a monitor and records an "up" check', async () => {
    axios.get.mockResolvedValueOnce({ status: 200 });
    const res = await request(app)
      .post('/api/monitors')
      .send({ name: 'Example', url: 'https://example.com', intervalSeconds: 60 });

    expect(res.status).toBe(201);
    expect(res.body._id).toBeDefined();
    expect(res.body.name).toBe('Example');
    expect(res.body.lastStatus).toBe('up'); // first check ran immediately

    const checks = await Check.countDocuments({ monitor: res.body._id });
    expect(checks).toBe(1);
  });

  test('a monitor whose request fails is recorded as "down"', async () => {
    axios.get.mockRejectedValueOnce(new Error('ENOTFOUND'));
    const res = await request(app)
      .post('/api/monitors')
      .send({ name: 'Dead host', url: 'https://nope.invalid' });

    expect(res.status).toBe(201);
    expect(res.body.lastStatus).toBe('down');
  });

  test('a 500 response counts as "down"', async () => {
    axios.get.mockResolvedValueOnce({ status: 500 });
    const res = await request(app)
      .post('/api/monitors')
      .send({ name: 'Broken', url: 'https://broken.example' });

    expect(res.body.lastStatus).toBe('down');
  });

  test('POST /api/monitors rejects invalid input with 400 and field details', async () => {
    const res = await request(app)
      .post('/api/monitors')
      .send({ name: '', url: 'not-a-url' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Validation failed');
    expect(res.body.details.length).toBeGreaterThan(0);
    const fields = res.body.details.map((d) => d.field);
    expect(fields).toContain('name');
    expect(fields).toContain('url');
  });

  test('GET /api/monitors lists monitors with stats and sparkline data', async () => {
    await Monitor.create({ name: 'A', url: 'https://a.example' });
    await Monitor.create({ name: 'B', url: 'https://b.example' });

    const res = await request(app).get('/api/monitors');
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0]).toHaveProperty('stats');
    expect(res.body[0]).toHaveProperty('spark');
  });

  test('GET /api/monitors/:id returns detail; unknown id returns 404', async () => {
    const created = await Monitor.create({ name: 'A', url: 'https://a.example' });

    const ok = await request(app).get(`/api/monitors/${created._id}`);
    expect(ok.status).toBe(200);
    expect(ok.body).toHaveProperty('recentChecks');
    expect(ok.body).toHaveProperty('incidents');

    const missing = await request(app).get('/api/monitors/64b2f0000000000000000000');
    expect(missing.status).toBe(404);
  });

  test('PATCH /api/monitors/:id/toggle flips the paused flag', async () => {
    const created = await Monitor.create({ name: 'A', url: 'https://a.example' });

    const res = await request(app).patch(`/api/monitors/${created._id}/toggle`);
    expect(res.status).toBe(200);
    expect(res.body.isPaused).toBe(true);
  });

  test('DELETE /api/monitors/:id removes the monitor and its checks', async () => {
    const created = await Monitor.create({ name: 'A', url: 'https://a.example' });
    await Check.create({ monitor: created._id, status: 'up', responseTimeMs: 100 });

    const res = await request(app).delete(`/api/monitors/${created._id}`);
    expect(res.status).toBe(200);
    expect(await Monitor.countDocuments()).toBe(0);
    expect(await Check.countDocuments()).toBe(0);
  });

  test('GET /api/monitors/summary returns fleet-wide counts', async () => {
    await Monitor.create({ name: 'A', url: 'https://a.example', lastStatus: 'up' });
    await Monitor.create({ name: 'B', url: 'https://b.example', lastStatus: 'down' });
    await Monitor.create({ name: 'C', url: 'https://c.example', lastStatus: 'up', isPaused: true });

    const res = await request(app).get('/api/monitors/summary');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(3);
    expect(res.body.up).toBe(1); // A
    expect(res.body.down).toBe(1); // B
    expect(res.body.paused).toBe(1); // C counts as paused even though lastStatus was "up"
  });

  test('POST /api/monitors/:id/check runs an immediate check', async () => {
    axios.get.mockResolvedValueOnce({ status: 200 });
    const m = await Monitor.create({ name: 'A', url: 'https://a.example' });
    expect(m.lastStatus).toBe('pending');

    const res = await request(app).post(`/api/monitors/${m._id}/check`);
    expect(res.status).toBe(200);
    expect(res.body.lastStatus).toBe('up');
    expect(await Check.countDocuments({ monitor: m._id })).toBe(1);
  });

  test('POST /api/monitors/:id/check returns 404 for an unknown id', async () => {
    const res = await request(app).post('/api/monitors/64b2f0000000000000000000/check');
    expect(res.status).toBe(404);
  });
});
