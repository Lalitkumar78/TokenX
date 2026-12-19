const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    branch: { type: mongoose.Schema.Types.ObjectId, ref: 'Branch', required: true },
    counter: { type: mongoose.Schema.Types.ObjectId, ref: 'Counter' },
    serviceType: { type: String, required: true },

    appointmentDate: { type: String, required: true }, // 'YYYY-MM-DD'
    appointmentTime: { type: String, required: true }, // 'HH:mm'

    status: {
      type: String,
      enum: ['scheduled', 'checked_in', 'completed', 'cancelled', 'rescheduled', 'no_show'],
      default: 'scheduled',
    },

    generatedToken: { type: mongoose.Schema.Types.ObjectId, ref: 'Token' }, // created on the day, on check-in

    rescheduledFrom: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment' },
    notes: { type: String },
  },
  { timestamps: true }
);

appointmentSchema.index({ customer: 1, appointmentDate: 1 });
appointmentSchema.index({ branch: 1, appointmentDate: 1 });

module.exports = mongoose.model('Appointment', appointmentSchema);
