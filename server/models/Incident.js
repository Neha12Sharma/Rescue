const mongoose = require('mongoose');

const noteSchema = new mongoose.Schema(
  {
    text: { type: String, required: true },
    authorName: { type: String, default: 'Admin' },
    authorRole: { type: String, default: 'ADMIN' },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    changedBy: { type: String, default: 'System' },
    note: { type: String, default: '' },
    changedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const incidentSchema = new mongoose.Schema({
  type: { type: String, required: true },
  description: { type: String },
  locationName: { type: String, default: '' },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true }, // [lng, lat]
  },
  severity: {
    type: String,
    enum: ['Critical', 'High', 'Medium', 'Low', 'Informational'],
    default: 'Low',
  },
  status: {
    type: String,
    enum: ['Reported', 'Verified', 'Assigned', 'InProgress', 'Resolved', 'Closed'],
    default: 'Reported',
  },
  reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  assignedResponders: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Responder' }],
  assignedHospital: { type: mongoose.Schema.Types.ObjectId, ref: 'Hospital' },
  peopleAffected: { type: Number, default: 0 },
  media: [{ type: String }],
  notes: { type: [noteSchema], default: [] },
  statusHistory: { type: [statusHistorySchema], default: [] },
  verifiedAt: { type: Date },
  assignedAt: { type: Date },
  resolvedAt: { type: Date },
  closedAt: { type: Date },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

incidentSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Incident', incidentSchema);
