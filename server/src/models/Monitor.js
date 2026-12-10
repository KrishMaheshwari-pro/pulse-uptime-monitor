const mongoose = require('mongoose');

/**
 * A Monitor is one thing the user wants watched — a website or API endpoint.
 *
 * The `last*` fields are a denormalised snapshot of the most recent check.
 * We store them on the Monitor so the dashboard can render current status
 * instantly without scanning the full Check history on every request.
 */
const monitorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    url: {
      type: String,
      required: true,
      trim: true,
    },
    // How often (in seconds) the watcher should ping this monitor.
    intervalSeconds: {
      type: Number,
      default: 60,
      min: 10,
      max: 86400, // 24 hours
    },
    isPaused: {
      type: Boolean,
      default: false,
    },

    // --- snapshot of the latest check -----------------------------------
    lastStatus: {
      type: String,
      enum: ['up', 'down', 'pending'],
      default: 'pending',
    },
    lastCheckedAt: { type: Date, default: null },
    lastResponseTimeMs: { type: Number, default: null },
  },
  { timestamps: true } // adds createdAt / updatedAt
);

module.exports = mongoose.model('Monitor', monitorSchema);
