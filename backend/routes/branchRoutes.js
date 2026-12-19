const express = require('express');
const router = express.Router();
const {
  createBranch,
  getBranches,
  getBranchById,
  updateBranch,
  deleteBranch,
} = require('../controllers/branchController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');

router.get('/', getBranches);
router.get('/:id', getBranchById);
router.post('/', protect, authorize('admin'), createBranch);
router.put('/:id', protect, authorize('admin'), updateBranch);
router.delete('/:id', protect, authorize('admin'), deleteBranch);

module.exports = router;
