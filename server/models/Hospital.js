const mongoose = require('mongoose');

const hospitalSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      sparse: true,
    },
    name: { type: String, default: '' },
    address: { type: String, default: '' },
    contactNumber: { type: String, default: '' },
    emergencyContact: { type: String, default: '' },
    coordinatorName: { type: String, default: '' },
    specialties: { type: [String], default: [] },
    facilities: { type: [String], default: [] },
    capacity: {
      totalBeds: { type: Number, default: 0, min: 0 },
      availableBeds: { type: Number, default: 0, min: 0 },
      occupiedBeds: { type: Number, default: 0, min: 0 },
      icuBeds: { type: Number, default: 0, min: 0 },
      availableIcuBeds: { type: Number, default: 0, min: 0 },
      edCapacity: { type: Number, default: 0, min: 0 },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Hospital', hospitalSchema);
