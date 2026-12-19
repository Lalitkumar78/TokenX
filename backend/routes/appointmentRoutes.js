const express = require('express');
const router = express.Router();
const {
  bookAppointment,
  getMyAppointments,
  cancelAppointment,
  rescheduleAppointment,
  checkInAppointment,
} = require('../controllers/appointmentController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');

router.post('/', protect, authorize('customer'), bookAppointment);
router.get('/mine', protect, authorize('customer'), getMyAppointments);
router.put('/:id/cancel', protect, cancelAppointment);
router.put('/:id/reschedule', protect, authorize('customer'), rescheduleAppointment);
router.put('/:id/checkin', protect, checkInAppointment);

module.exports = router;
