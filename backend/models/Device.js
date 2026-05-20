const mongoose = require('mongoose');

const deviceSchema = new mongoose.Schema({
  ipAddress: {
    type: String,
    unique: true,
    sparse: true
  },
  macAddress: {
    type: String,
    required: true,
    unique: true,
    sparse: true
  },
  hostname: String,
  deviceType: String,
  status: {
    type: String,
    enum: ['online', 'offline', 'unknown'],
    default: 'unknown'
  },
  os: String,
  manufacturer: String,
  lastSeen: Date,
  network: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Network'
  },
  // Additional metadata for admin registration
  metadata: {
    department: String,
    office: String,
    registeredAt: Date,
    registeredBy: String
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

module.exports = mongoose.model('Device', deviceSchema);
