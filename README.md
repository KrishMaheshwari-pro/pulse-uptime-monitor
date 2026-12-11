# 📡 Pulse: Website & API Uptime Monitor

Pulse is a full-stack MERN application that watches your websites and APIs around the clock. It records every check and shows you uptime, response times, and exactly when things broke, so you learn about an outage before your users do.

> Built as a practical software-development assessment. The emphasis is on a clean, maintainable and genuinely functional full-stack implementation that is small enough to understand completely end to end.

![Dashboard](docs/screenshots/01-dashboard.png)

---

## The problem it solves

When a website or API goes down, you usually hear about it from an annoyed user rather than from your own tooling. Pulse keeps pinging the endpoints you care about, stores the full history of every check, and answers three questions:

- Is each endpoint up or down right now?
- What is its uptime % and average response time?
- When did it go down, and for how long (incident history)?

---

## Features

- Add, edit and delete monitors. Any `http(s)` URL can be watched on a chosen interval.
- A background watcher: a scheduled job pings every due monitor automatically.
- On-demand "Check now" to trigger an immediate check for any monitor from the UI.
- Up/down detection: 2xx to 3xx counts as up, while 4xx/5xx, timeouts and DNS failures count as down. Failures are handled gracefully and never crash the server.
- Fleet status banner, an at-a-glance "all systems operational / N down" headline with overall 24h uptime, computed via a MongoDB aggregation.
- Live dashboard with status, uptime %, average response time and a response-time sparkline per monitor, auto-refreshing. You can filter by status and search by name or URL; failing monitors are sorted to the top.
- Monitor detail page: a 40-check status-history bar, a response-time chart, an incident log (down-to-up periods with duration) and a recent-checks table.
- Pause and resume monitors.
- Toast notifications, with validation and error handling on both the client and the server.
- Tested with a Jest + Supertest suite covering the major workflows.

### Screenshots

| Monitor detail (healthy) | Incident tracking (down) | New-monitor modal |
|---|---|---|
| ![Detail](docs/screenshots/02-monitor-detail.png) | ![Down](docs/screenshots/04-monitor-detail-down.png) | ![Modal](docs/screenshots/03-new-monitor-modal.png) |

---

## Technologies used

**Backend**
- Node.js + Express for the REST API
- MongoDB + Mongoose for data storage and schema modelling
- node-cron to schedule the background checks
- axios to perform the outbound pings
- express-validator for request validation

**Frontend**
- React (Vite) for the UI
- React Router for client-side routing
- Recharts for the response-time chart
- axios for API calls

**Testing**
- Jest + Supertest for backend API/integration tests
- Vitest + React Testing Library for frontend unit/component tests
- mongodb-memory-server: a real, disposable MongoDB for tests and zero-setup dev

---

## Application architecture

```
01-developer-mern-app/
├── server/                     # Node + Express + MongoDB API
│   ├── src/
│   │   ├── index.js            # boot: connect DB → start scheduler → listen
│   │   ├── app.js              # Express app (middleware + routes + error handler)
│   │   ├── config/db.js        # Mongo connection (Atlas or in-memory fallback)
│   │   ├── models/             # Mongoose schemas: Monitor, Check
│   │   ├── controllers/        # request handlers (business logic)
│   │   ├── routes/             # URL → controller mapping + validation rules
│   │   ├── services/           # checkRunner (pings) + scheduler (cron)
│   │   ├── middleware/         # validate + central error handler
│   │   └── utils/              # asyncHandler
│   └── tests/                  # Jest + Supertest
└── client/                     # React + Vite frontend
    └── src/
        ├── pages/              # Dashboard, MonitorDetail
        ├── components/         # Header, MonitorCard, MonitorForm, StatusDot, ...
        ├── api/client.js       # typed wrapper around the REST API
        └── utils/format.js     # shared display helpers
```

**Layered backend.** A request flows `route → validation middleware → controller → model`, and any error is funnelled through one central error handler so every failure returns a consistent JSON shape and the server stays up.

**The watcher.** `services/scheduler.js` runs a lightweight cron tick every 10 seconds. Each tick works out which monitors are due (not paused, and their interval has elapsed) and runs those checks in parallel. `services/checkRunner.js` performs one ping, decides up/down, saves a `Check` document, and updates a small denormalised snapshot on the `Monitor` so the dashboard renders instantly.

### Data model

- **Monitor**: `name`, `url`, `intervalSeconds`, `isPaused`, plus a snapshot of the latest check (`lastStatus`, `lastCheckedAt`, `lastResponseTimeMs`).
- **Check**: one document per ping, holding `monitor` (ref), `status`, `statusCode`, `responseTimeMs`, `error` and `checkedAt`. Uptime %, charts and incidents are all computed from the `Check` history.

### API reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Health check |
| `GET` | `/api/monitors` | List monitors with 24h stats + sparkline |
| `GET` | `/api/monitors/summary` | Fleet-wide counts + 24h uptime (MongoDB aggregation) |
| `POST` | `/api/monitors` | Create a monitor (runs a first check immediately) |
| `GET` | `/api/monitors/:id` | Monitor detail: stats, recent checks, incidents |
| `POST` | `/api/monitors/:id/check` | Run an on-demand check immediately |
| `PUT` | `/api/monitors/:id` | Update a monitor |
| `PATCH` | `/api/monitors/:id/toggle` | Pause / resume |
| `DELETE` | `/api/monitors/:id` | Delete a monitor and its checks |

---

## Getting started

### Prerequisites
- Node.js 18+ and npm
- MongoDB is optional; see *Configuration* below.

### 1. Backend

```bash
cd server
npm install
cp .env.example .env     # (Windows: copy .env.example .env)
npm run dev              # starts on http://localhost:5000
```

### 2. Frontend (in a second terminal)

```bash
cd client
npm install
npm run dev              # starts on http://localhost:5173
```

Open **http://localhost:5173**.

### Configuration

The backend reads `MONGO_URI` from `server/.env`:

- Leave it empty and the app launches a real, temporary in-memory MongoDB automatically. This is ideal for a quick run with zero setup (data resets when the server stops).
- Set it to a local or Atlas connection string if you want the data to persist:
  ```
  # local MongoDB server
  MONGO_URI=mongodb://localhost:27017/pulse
  # …or MongoDB Atlas
  # MONGO_URI=mongodb+srv://USER:PASSWORD@cluster0.xxxx.mongodb.net/pulse
  PORT=5000
  ```
  > Tip: with a local server you can browse the stored data in MongoDB Compass. Connect to `mongodb://localhost:27017` and open the `pulse` database (`monitors` and `checks` collections).

### Running the tests

```bash
# backend: Jest + Supertest (12 tests)
cd server && npm test

# frontend: Vitest + React Testing Library (8 tests)
cd client && npm test
```

---

## Known limitations & future work

These are deliberate scope decisions rather than oversights:

- Alerting is in-app only. Incidents show on the dashboard; email or Slack notifications are a natural next step (nodemailer or a webhook would do it).
- Single workspace, no auth. All monitors are shared. Per-user accounts (JWT) would be the next addition for a multi-user product.
- Checks run from one machine. A production monitor would check from multiple regions to avoid false positives from a single network path.
- The uptime window is fixed at 24h on the dashboard. Configurable ranges (7d/30d) would be a nice enhancement.
- The frontend bundle includes the full Recharts library; code-splitting it would reduce the initial load.

---

## AI development experience: Code0

This project was built with the Code0 VS Code extension as an AI pair programmer. See [`CODE0_USAGE.md`](CODE0_USAGE.md) for a detailed write-up of the specific tasks where Code0 was used, what it helped with, and what was independently verified.

---

## Author

**Krish Maheshwari**. Built for the Frigga Cloud Software Developer Intern assessment.
