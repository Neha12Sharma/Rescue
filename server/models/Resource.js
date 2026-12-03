const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: [
        'Medical',
        'Rescue Equipment',
        'Vehicle',
        'Shelter',
        'Food & Water',
        'Communication',
        'Other',
      ],
      default: 'Other',
    },
    quantity: { type: Number, required: true, min: 0 },
    availableQuantity: { type: Number, required: true, min: 0 },
    unit: { type: String, default: 'units', trim: true },
    location: { type: String, default: '', trim: true },
    status: {
      type: String,
      enum: ['Available', 'Low Stock', 'Deployed', 'Maintenance', 'Unavailable'],
      default: 'Available',
    },
    notes: { type: String, default: '', trim: true },
    allocations: [
      {
        incidentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Incident' },
        quantity: { type: Number, required: true, min: 1 },
        allocatedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Resource', resourceSchema);
