const mongoose = require('mongoose');

const fieldReportSchema = new mongoose.Schema(
  {
    incidentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Incident',
      required: true,
    },
    responderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Responder',
      required: true,
    },
    reportType: {
      type: String,
      enum: [
        'Situation Update',
        'Rescue Update',
        'Medical Assistance Request',
        'Resource Request',
        'Safety Hazard',
        'Access Blockage',
        'Operation Completion',
      ],
      required: true,
    },
    situation: { type: String, required: true, trim: true },
    peopleRescued: { type: Number, default: 0, min: 0 },
    injuriesObserved: { type: String, default: '', trim: true },
    hazardsIdentified: { type: String, default: '', trim: true },
    assistanceRequired: { type: String, default: '', trim: true },
    equipmentRequired: { type: String, default: '', trim: true },
    notes: { type: String, default: '', trim: true },
    location: {
      lat: { type: Number },
      lng: { type: Number },
      address: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('FieldReport', fieldReportSchema);
