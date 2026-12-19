const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: ['token_update', 'appointment_reminder', 'promotion', 'system', 'emergency'],
      default: 'token_update',
    },
    channel: {
      type: [String],
      enum: ['in_app', 'email', 'whatsapp', 'sms'],
      default: ['in_app'],
    },
    relatedToken: { type: mongoose.Schema.Types.ObjectId, ref: 'Token' },
    relatedAppointment: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment' },
    isRead: { type: Boolean, default: false },
    sentAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Notification', notificationSchema);
