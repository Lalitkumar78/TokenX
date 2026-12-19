const express = require('express');
const router = express.Router();
const {
  createCounter,
  getCounters,
  updateCounter,
  deleteCounter,
  getCounterQueue,
} = require('../controllers/counterController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');

router.get('/', getCounters);
router.get('/:id/queue', getCounterQueue);
router.post('/', protect, authorize('admin'), createCounter);
router.put('/:id', protect, authorize('admin'), updateCounter);
router.delete('/:id', protect, authorize('admin'), deleteCounter);

module.exports = router;
