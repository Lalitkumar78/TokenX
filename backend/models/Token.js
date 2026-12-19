const mongoose = require('mongoose');

const tokenSchema = new mongoose.Schema(
  {
    tokenNumber: { type: Number, required: true }, // sequential per counter per day
    displayCode: { type: String, required: true }, // e.g. "A-014"
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    branch: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', required: true },
    counter: { type: mongoose.Schema.Types.ObjectId, ref: 'Counter', required: true },
    serviceType: { type: String, required: true },

    status: {
      type: String,
      enum: ['waiting', 'called', 'serving', 'completed', 'skipped', 'cancelled', 'no_show'],
      default: 'waiting',
    },
    priority: {
      type: String,
      enum: ['normal', 'emergency', 'senior_citizen', 'pwd'],
      default: 'normal',
    },

    qrCode: { type: String }, // base64 / URL of generated QR
    isCheckedIn: { type: Boolean, default: false }, // via QR scan
    checkedInAt: { type: Date },

    bookedAt: { type: Date, default: Date.now },
    calledAt: { type: Date },
    servedStartAt: { type: Date },
    completedAt: { type: Date },

    estimatedWaitMinutes: { type: Number }, // AI-predicted, updated periodically
    actualWaitMinutes: { type: Number }, // computed after completion, used to retrain/calibrate AI

    isNoShowRisk: { type: Boolean, default: false }, // AI no-show prediction flag
    noShowProbability: { type: Number }, // 0-1

    linkedAppointment: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment' },

    date: { type: String, required: true }, // 'YYYY-MM-DD' for easy daily querying/reset
  },
  { timestamps: true }
);

tokenSchema.index({ branch: 1, counter: 1, date: 1, tokenNumber: 1 });
tokenSchema.index({ customer: 1, date: 1 });

module.exports = mongoose.model('Token', tokenSchema);
