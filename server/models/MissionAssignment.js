const mongoose = require('mongoose');

const missionAssignmentSchema = new mongoose.Schema(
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
    status: {
      type: String,
      enum: [
        'Assigned',
        'Accepted',
        'Declined',
        'En Route',
        'On Scene',
        'In Progress',
        'Completed',
      ],
      default: 'Assigned',
    },
    declineReason: { type: String, default: '' },
    instructions: { type: String, default: '' },
    requiredEquipment: { type: [String], default: [] },
    peopleRescued: { type: Number, default: 0, min: 0 },
    finalReport: { type: String, default: '' },
    acceptedAt: { type: Date },
    declinedAt: { type: Date },
    enRouteAt: { type: Date },
    onSceneAt: { type: Date },
    inProgressAt: { type: Date },
    completedAt: { type: Date },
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

module.exports = mongoose.model('MissionAssignment', missionAssignmentSchema);
