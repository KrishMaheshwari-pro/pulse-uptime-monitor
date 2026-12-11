# 📡 Pulse — Website & API Uptime Monitor

A full-stack **MERN** application that watches your websites and APIs around the clock, records every check, and shows you uptime, response times, and exactly when things broke — so you find out about an outage before your users do.

> Built as a practical software-development assessment. The emphasis is on a clean, maintainable, genuinely-functional full-stack implementation that is small enough to understand completely end-to-end.

![Dashboard](docs/screenshots/01-dashboard.png)

---

## The problem it solves

When a website or API goes down, you usually hear about it from an annoyed user, not from your tooling. **Pulse** continuously pings the endpoints you care about, stores the full history of every check, and surfaces:

- Is each endpoint **up or down right now?**
- What's its **uptime %** and **average response time**?
- **When** did it go down, and for **how long** (incident history)?

---

## Features

- ✅ **Add / edit / delete monitors** — watch any `http(s)` URL on a chosen interval
- ✅ **Background watcher** — a scheduled job pings every *due* monitor automatically
- ✅ **On-demand "Check now"** — trigger an immediate check for any monitor from the UI
- ✅ **Up / down detection** — 2xx–3xx = up; 4xx/5xx, timeouts and DNS failures = down (handled gracefully, never crashes the server)
- ✅ **Fleet status banner** — an at-a-glance "all systems operational / N down" headline with overall 24h uptime, computed via a **MongoDB aggregation**
- ✅ **Live dashboard** — status, uptime %, average response time and a response-time sparkline per monitor, auto-refreshing; **filter** by status and **search** by name/URL, with failing monitors sorted to the top
- ✅ **Monitor detail** — a 40-check status-history bar, response-time chart, incident log (down→up periods with duration), and a recent-checks table
- ✅ **Pause / resume** monitors
- ✅ **Toast notifications** plus **validation and error handling** on both the client and the server
- ✅ **Tested** — a Jest + Supertest suite covering the major workflows

### Screenshots

| Monitor detail (healthy) | Incident tracking (down) | New-monitor modal |
|---|---|---|
| ![Detail](docs/screenshots/02-monitor-detail.png) | ![Down](docs/screenshots/04-monitor-detail-down.png) | ![Modal](docs/screenshots/03-new-monitor-modal.png) |

---

## Technologies used

**Backend**
- **Node.js + Express** — REST API
- **MongoDB + Mongoose** — data storage & schema modelling
- **node-cron** — scheduling the background checks
- **axios** — performing the outbound pings
- **express-validator** — request validation

**Frontend**
- **React (Vite)** — UI
- **React Router** — client-side routing
- **Recharts** — the response-time chart
- **axios** — API calls

**Testing**
- **Jest + Supertest** — backend API/integration tests
- **Vitest + React Testing Library** — frontend unit/component tests
- **mongodb-memory-server** — a real, disposable MongoDB for tests & zero-setup dev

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

**The watcher.** `services/scheduler.js` runs a lightweight cron tick every 10 seconds. Each tick asks "which monitors are *due* (not paused, and their interval has elapsed)?" and runs those checks in parallel. `services/checkRunner.js` performs one ping, decides up/down, saves a `Check` document, and updates a small denormalised snapshot on the `Monitor` so the dashboard renders instantly.

### Data model

- **Monitor** — `name`, `url`, `intervalSeconds`, `isPaused`, and a snapshot of the latest check (`lastStatus`, `lastCheckedAt`, `lastResponseTimeMs`).
- **Check** — one document per ping: `monitor` (ref), `status`, `statusCode`, `responseTimeMs`, `error`, `checkedAt`. Uptime %, charts, and incidents are all computed from the `Check` history.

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
- **Node.js 18+** and npm
- MongoDB is **optional** — see *Configuration* below.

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

- **Leave it empty** → the app launches a real, temporary **in-memory MongoDB** automatically. Perfect for a quick run with zero setup (data resets when the server stops).
- **Set it to a local or Atlas connection string** → data persists:
  ```
  # local MongoDB server
  MONGO_URI=mongodb://localhost:27017/pulse
  # …or MongoDB Atlas
  # MONGO_URI=mongodb+srv://USER:PASSWORD@cluster0.xxxx.mongodb.net/pulse
  PORT=5000
  ```
  > Tip: with a local server you can browse the stored data in **MongoDB Compass** — connect to `mongodb://localhost:27017` and open the `pulse` database (`monitors` and `checks` collections).

### Running the tests

```bash
# backend — Jest + Supertest (12 tests)
cd server && npm test

# frontend — Vitest + React Testing Library (8 tests)
cd client && npm test
```

---

## Known limitations & future work

Being honest about scope (these are deliberate, not accidental):

- **Alerting is in-app only.** Incidents show on the dashboard; email/Slack notifications are a natural next step (would use `nodemailer` / a webhook).
- **Single workspace / no auth.** All monitors are shared. Per-user accounts (JWT) would be the next addition for a multi-user product.
- **Checks run from one machine.** A production monitor would check from multiple regions to avoid false positives from a single network path.
- **Uptime window is fixed at 24h** on the dashboard; configurable ranges (7d/30d) would be a nice enhancement.
- **Frontend bundle** includes the full Recharts library; code-splitting it would reduce initial load.

---

## AI development experience — Code0

This project was built using the **Code0 VS Code extension** as an AI pair-programmer. See **[`CODE0_USAGE.md`](CODE0_USAGE.md)** for a detailed write-up of specific tasks where Code0 was used, what it helped with, and what was independently verified.

---

## Author

**Krish Maheshwari** — built for the Frigga Cloud Software Developer Intern assessment.
