const mongoose = require('mongoose');

const adminSettingsSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      sparse: true,
    },
    notifications: {
      criticalAlerts: { type: Boolean, default: true },
      statusChanges: { type: Boolean, default: true },
      responderUpdates: { type: Boolean, default: true },
      hospitalTransfers: { type: Boolean, default: true },
    },
    systemConfig: {
      organizationName: { type: String, default: 'ResQ Emergency Command' },
      emergencyHotline: { type: String, default: '112' },
      defaultMapZoom: { type: Number, default: 12, min: 3, max: 18 },
      autoAssignSeverityAlert: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('AdminSettings', adminSettingsSchema);
