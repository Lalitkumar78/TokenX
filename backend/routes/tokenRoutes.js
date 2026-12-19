const express = require('express');
const router = express.Router();
const {
  bookToken,
  getMyTokens,
  getTokenById,
  cancelToken,
  rescheduleToken,
  checkInToken,
  callNextToken,
  startServing,
  skipToken,
  requeueToken,
  completeToken,
  getTodayQueueForStaff,
} = require('../controllers/tokenController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');

// Customer routes
router.post('/', protect, authorize('customer'), bookToken);
router.get('/mine', protect, authorize('customer'), getMyTokens);
router.put('/:id/cancel', protect, cancelToken);
router.put('/:id/reschedule', protect, authorize('customer'), rescheduleToken);
router.put('/:id/checkin', protect, authorize('customer'), checkInToken);

// Staff routes
router.get('/counter/:counterId/today', protect, authorize('staff', 'admin'), getTodayQueueForStaff);
router.post('/counter/:counterId/call-next', protect, authorize('staff', 'admin'), callNextToken);
router.put('/:id/start-serving', protect, authorize('staff', 'admin'), startServing);
router.put('/:id/skip', protect, authorize('staff', 'admin'), skipToken);
router.put('/:id/requeue', protect, authorize('staff', 'admin'), requeueToken);
router.put('/:id/complete', protect, authorize('staff', 'admin'), completeToken);

// Shared (must come after specific routes to avoid ':id' swallowing them)
router.get('/:id', protect, getTokenById);

module.exports = router;
