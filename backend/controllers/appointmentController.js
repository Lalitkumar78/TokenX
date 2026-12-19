const Appointment = require('../models/Appointment');
const Counter = require('../models/Counter');
const Token = require('../models/Token');
const { buildDisplayCode, generateQRCode, getTodayDateString } = require('../utils/tokenHelper');
const { estimateWaitTime } = require('../ai/waitTimePredictor');
const { getIO } = require('../socket/socketHandler');

// @desc   Book an appointment for a future date/time
// @route  POST /api/appointments
// @access Private/Customer
const bookAppointment = async (req, res, next) => {
  try {
    const { branchId, counterId, serviceType, appointmentDate, appointmentTime } = req.body;

    const appointment = await Appointment.create({
      customer: req.user._id,
      branch: branchId,
      counter: counterId,
      serviceType,
      appointmentDate,
      appointmentTime,
    });

    res.status(201).json({ success: true, message: 'Appointment booked', data: appointment });
  } catch (error) {
    next(error);
  }
};

// @desc   Get logged-in customer's appointments
// @route  GET /api/appointments/mine
// @access Private/Customer
const getMyAppointments = async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ customer: req.user._id })
      .sort({ appointmentDate: -1 })
      .populate('branch', 'name city')
      .populate('counter', 'name serviceType');

    res.json({ success: true, count: appointments.length, data: appointments });
  } catch (error) {
    next(error);
  }
};

// @desc   Cancel an appointment
// @route  PUT /api/appointments/:id/cancel
// @access Private/Customer
const cancelAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' });

    appointment.status = 'cancelled';
    await appointment.save();

    res.json({ success: true, message: 'Appointment cancelled', data: appointment });
  } catch (error) {
    next(error);
  }
};

// @desc   Reschedule an appointment to a new date/time
// @route  PUT /api/appointments/:id/reschedule
// @access Private/Customer
const rescheduleAppointment = async (req, res, next) => {
  try {
    const { appointmentDate, appointmentTime } = req.body;
    const oldAppointment = await Appointment.findById(req.params.id);
    if (!oldAppointment) return res.status(404).json({ success: false, message: 'Appointment not found' });

    oldAppointment.status = 'rescheduled';
    await oldAppointment.save();

    const newAppointment = await Appointment.create({
      customer: oldAppointment.customer,
      branch: oldAppointment.branch,
      counter: oldAppointment.counter,
      serviceType: oldAppointment.serviceType,
      appointmentDate,
      appointmentTime,
      rescheduledFrom: oldAppointment._id,
    });

    res.json({ success: true, message: 'Appointment rescheduled', data: newAppointment });
  } catch (error) {
    next(error);
  }
};

// @desc   Convert a same-day appointment into a live token upon check-in
// @route  PUT /api/appointments/:id/checkin
// @access Private/Customer or Staff (front-desk)
const checkInAppointment = async (req, res, next) => {
  try {
    const appointment = await Appointment.findById(req.params.id).populate('counter');
    if (!appointment) return res.status(404).json({ success: false, message: 'Appointment not found' });

    const today = getTodayDateString();
    if (appointment.appointmentDate !== today) {
      return res.status(400).json({ success: false, message: 'Check-in only allowed on the appointment date' });
    }

    const counter = appointment.counter;
    const lastToken = await Token.findOne({ counter: counter._id, date: today }).sort({ tokenNumber: -1 });
    const tokenNumber = lastToken ? lastToken.tokenNumber + 1 : 1;
    const displayCode = buildDisplayCode(counter.name, tokenNumber);

    const waitingCount = await Token.countDocuments({ counter: counter._id, date: today, status: 'waiting' });
    const estimatedWaitMinutes = await estimateWaitTime({
      branchId: appointment.branch,
      counterId: counter._id,
      waitingCount,
      avgServiceTimeMinutes: counter.avgServiceTimeMinutes,
    });

    const token = await Token.create({
      tokenNumber,
      displayCode,
      customer: appointment.customer,
      branch: appointment.branch,
      counter: counter._id,
      serviceType: appointment.serviceType,
      estimatedWaitMinutes,
      linkedAppointment: appointment._id,
      isCheckedIn: true,
      checkedInAt: new Date(),
      date: today,
    });

    token.qrCode = await generateQRCode({ tokenId: token._id, displayCode, date: today });
    await token.save();

    appointment.status = 'checked_in';
    appointment.generatedToken = token._id;
    await appointment.save();

    getIO().to(`counter:${counter._id}`).emit('queue:updated', { counterId: counter._id, event: 'appointment_checkin' });

    res.json({ success: true, message: 'Checked in, token generated', data: { appointment, token } });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  bookAppointment,
  getMyAppointments,
  cancelAppointment,
  rescheduleAppointment,
  checkInAppointment,
};
