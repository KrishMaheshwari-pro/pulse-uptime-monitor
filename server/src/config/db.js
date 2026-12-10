const mongoose = require('mongoose');

// Holds the in-memory MongoDB instance when one is used (development only).
let memoryServer;

/**
 * Connect to MongoDB.
 *
 * - If MONGO_URI is set (e.g. a MongoDB Atlas string), we connect to it.
 * - If it is NOT set, we spin up a real but temporary in-memory MongoDB so the
 *   app runs with zero local setup. This keeps development friction-free while
 *   still exercising the exact same Mongoose code path as production.
 */
async function connectDB(uriOverride) {
  let uri = uriOverride || process.env.MONGO_URI;

  if (!uri) {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
    console.log('[db] No MONGO_URI set — started a temporary in-memory MongoDB.');
  }

  await mongoose.connect(uri);
  console.log(`[db] Connected to MongoDB (database: "${mongoose.connection.name}")`);
  return uri;
}

/** Cleanly close the connection (and stop the in-memory server if we started one). */
async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = undefined;
  }
}

module.exports = { connectDB, disconnectDB };
