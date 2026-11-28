const mongoose = require('mongoose');

const responderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      sparse: true,
    },
    name: { type: String, required: true, trim: true },
    email: { type: String, default: '', trim: true },
    phone: { type: String, default: '', trim: true },
    roleType: {
      type: String,
      enum: [
        'Paramedic',
        'Firefighter',
        'Search & Rescue',
        'Police',
        'Coordinator',
        'Volunteer',
        'Other',
      ],
      default: 'Search & Rescue',
    },
    unit: { type: String, default: '', trim: true },
    location: { type: String, default: '', trim: true },
    availability: {
      type: String,
      enum: ['Available', 'Busy', 'On Duty', 'Off Duty', 'Unavailable'],
      default: 'Available',
    },
    assignedIncidents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Incident' }],
    notes: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Responder', responderSchema);
