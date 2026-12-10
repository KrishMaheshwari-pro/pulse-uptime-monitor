const mongoose = require('mongoose');

/**
 * A Check is the result of one single ping of a monitor's URL.
 * The full history of checks is what we aggregate into uptime %, response-time
 * charts and incident periods.
 */
const checkSchema = new mongoose.Schema({
  monitor: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Monitor',
    required: true,
    index: true, // we query checks by monitor constantly
  },
  status: {
    type: String,
    enum: ['up', 'down'],
    required: true,
  },
  statusCode: { type: Number, default: null }, // HTTP status; null if no response
  responseTimeMs: { type: Number, default: null },
  error: { type: String, default: null }, // set when the request failed
  checkedAt: { type: Date, default: Date.now, index: true },
});

module.exports = mongoose.model('Check', checkSchema);
