require('dotenv').config();

const createApp = require('./app');
const { connectDB } = require('./config/db');
const { startScheduler } = require('./services/scheduler');

const PORT = process.env.PORT || 5000;

/**
 * Boot sequence:
 *   1. Connect to MongoDB (Atlas if MONGO_URI is set, else in-memory).
 *   2. Start the background watcher that pings due monitors.
 *   3. Start the HTTP API server.
 */
async function start() {
  await connectDB();
  startScheduler();

  const app = createApp();
  app.listen(PORT, () => {
    console.log(`[server] Pulse API listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error('[server] failed to start:', err);
  process.exit(1);
});
