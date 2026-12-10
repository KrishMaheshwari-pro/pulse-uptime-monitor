const express = require('express');
const cors = require('cors');
const monitorRoutes = require('./routes/monitorRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

/**
 * Build and return the Express app WITHOUT starting it listening.
 * Keeping creation separate from listening lets tests import the app and make
 * requests against it in-memory (via supertest) with no open port.
 */
function createApp() {
  const app = express();

  app.use(cors()); // allow the React dev server (different port) to call us
  app.use(express.json()); // parse JSON request bodies

  // Simple health check — handy for uptime checks and for verifying the server.
  app.get('/api/health', (req, res) =>
    res.json({ status: 'ok', time: new Date().toISOString() })
  );

  app.use('/api/monitors', monitorRoutes);

  // These must come last: unmatched routes → 404, then the central error handler.
  app.use(notFound);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
