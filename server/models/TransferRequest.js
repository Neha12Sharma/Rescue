const mongoose = require('mongoose');

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    updatedByName: { type: String, default: '' },
    note: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const transferRequestSchema = new mongoose.Schema(
  {
    incidentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Incident',
      required: true,
    },
    hospitalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital',
      required: true,
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    sendingAuthority: { type: String, default: '' },
    patientCount: { type: Number, required: true, min: 1 },
    injuredCount: { type: Number, default: 0, min: 0 },
    patientCondition: { type: String, default: '' },
    requiredFacilities: { type: [String], default: [] },
    requiredAssistance: { type: String, default: '' },
    estimatedArrivalTime: { type: String, default: '' },
    status: {
      type: String,
      enum: ['Requested', 'Accepted', 'Declined', 'In Transit', 'Arrived', 'Completed'],
      default: 'Requested',
    },
    declineReason: { type: String, default: '' },
    arrivedAt: { type: Date },
    completedAt: { type: Date },
    statusHistory: { type: [statusHistorySchema], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model('TransferRequest', transferRequestSchema);
