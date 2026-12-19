const mongoose = require('mongoose');

const counterSchema = new mongoose.Schema(
  {
    branch: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', required: true },
    name: { type: String, required: true }, // e.g. "Counter 1", "OPD - Dr. Sharma"
    serviceType: { type: String, required: true }, // e.g. "General Checkup", "Loan Desk"
    assignedStaff: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: {
      type: String,
      enum: ['active', 'inactive', 'on_break'],
      default: 'active',
    },
    currentTokenNumber: { type: Number, default: 0 }, // token currently being served
    avgServiceTimeMinutes: { type: Number, default: 10 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Counter', counterSchema);
