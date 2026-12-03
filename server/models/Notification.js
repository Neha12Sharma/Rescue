const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['incident', 'dispatch', 'hospital', 'resource', 'system'],
      default: 'system',
    },
    severity: {
      type: String,
      enum: ['critical', 'high', 'medium', 'info'],
      default: 'info',
    },
    entityType: { type: String, default: '' },
    entityId: { type: String, default: '' },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Notification', notificationSchema);
