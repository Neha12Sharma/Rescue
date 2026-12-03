const mongoose = require('mongoose');

const resourceRequestSchema = new mongoose.Schema(
  {
    responderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Responder',
      required: true,
    },
    incidentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Incident',
      required: true,
    },
    resourceType: {
      type: String,
      enum: [
        'Rescue vehicles',
        'Ambulances',
        'Medical equipment',
        'Rescue equipment',
        'Food and water',
        'Protective equipment',
        'Additional personnel',
      ],
      required: true,
    },
    quantity: { type: Number, required: true, min: 1 },
    priority: {
      type: String,
      enum: ['Critical', 'High', 'Medium', 'Low'],
      default: 'Medium',
    },
    reason: { type: String, required: true, trim: true },
    location: { type: String, default: '', trim: true },
    status: {
      type: String,
      enum: ['Requested', 'Under Review', 'Approved', 'Rejected', 'Dispatched', 'Received'],
      default: 'Requested',
    },
    statusHistory: [
      {
        status: { type: String, required: true },
        changedBy: { type: String, default: 'RESPONDER' },
        note: { type: String, default: '' },
        changedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('ResourceRequest', resourceRequestSchema);
