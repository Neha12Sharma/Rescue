const mongoose = require('mongoose');

const incidentSchema = new mongoose.Schema({
  type: { type: String, required: true }, // e.g., 'FIRE', 'FLOOD', etc.
  description: { type: String },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true }, // [lng, lat]
  },
  severity: { type: String, enum: ['Critical','High','Medium','Low','Informational'], default: 'Low' },
  status: { type: String, enum: ['Reported','InProgress','Resolved','Closed'], default: 'Reported' },
  reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  peopleAffected: { type: Number, default: 0 },
  media: [{ url: String, type: String }], // optional image/video URLs
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

incidentSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Incident', incidentSchema);
