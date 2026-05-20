const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  deviceMacAddress: {
    type: String,
    required: true,
  },
  deviceIP: {
    type: String,
  },
  targetIP: {
    type: String,
  },
  conflictIP: {
    type: String,
  },
  suggestedIP: {
    type: String,
  },
  message: {
    type: String,
    required: true,
  },
  notificationType: {
    type: String,
    enum: ['ip-conflict', 'device-alert', 'general'],
    default: 'general',
  },
  severity: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    default: 'medium',
  },
  read: {
    type: Boolean,
    default: false,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('Notification', notificationSchema);
