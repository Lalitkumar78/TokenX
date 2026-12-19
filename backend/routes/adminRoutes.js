const express = require('express');
const router = express.Router();
const {
  createStaff,
  getStaff,
  updateStaffStatus,
  assignStaff,
  getTodayAnalytics,
  generateReport,
} = require('../controllers/adminController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');

router.use(protect, authorize('admin'));

router.post('/staff', createStaff);
router.get('/staff', getStaff);
router.put('/staff/:id/status', updateStaffStatus);
router.put('/staff/:id/assign', assignStaff);

router.get('/analytics/:branchId/today', getTodayAnalytics);
router.get('/reports/:branchId', generateReport);

module.exports = router;
