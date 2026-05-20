const mongoose = require('mongoose');

const scanSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  network: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Network',
    required: true
  },
  scanType: {
    type: String,
    enum: ['full', 'quick', 'custom'],
    default: 'quick'
  },
  status: {
    type: String,
    enum: ['pending', 'running', 'completed', 'failed'],
    default: 'pending'
  },
  startTime: Date,
  endTime: Date,
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  schedule: {
    recurring: Boolean,
    interval: String
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Scan', scanSchema);
