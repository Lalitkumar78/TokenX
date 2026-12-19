const express = require('express');
const router = express.Router();
const { submitFeedback, getBranchFeedback } = require('../controllers/feedbackController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');

router.post('/', protect, authorize('customer'), submitFeedback);
router.get('/branch/:branchId', protect, authorize('admin', 'staff'), getBranchFeedback);

module.exports = router;
