const Branch = require('../models/Branch');

// @desc   Create a branch
// @route  POST /api/branches
// @access Private/Admin
const createBranch = async (req, res, next) => {
  try {
    const branch = await Branch.create(req.body);
    res.status(201).json({ success: true, data: branch });
  } catch (error) {
    next(error);
  }
};

// @desc   Get all branches (customers see only active ones)
// @route  GET /api/branches
// @access Public
const getBranches = async (req, res, next) => {
  try {
    const filter = req.user && req.user.role === 'admin' ? {} : { isActive: true };
    const branches = await Branch.find(filter).sort({ name: 1 });
    res.json({ success: true, count: branches.length, data: branches });
  } catch (error) {
    next(error);
  }
};

// @desc   Get single branch
// @route  GET /api/branches/:id
// @access Public
const getBranchById = async (req, res, next) => {
  try {
    const branch = await Branch.findById(req.params.id);
    if (!branch) return res.status(404).json({ success: false, message: 'Branch not found' });
    res.json({ success: true, data: branch });
  } catch (error) {
    next(error);
  }
};

// @desc   Update branch (details, working hours)
// @route  PUT /api/branches/:id
// @access Private/Admin
const updateBranch = async (req, res, next) => {
  try {
    const branch = await Branch.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!branch) return res.status(404).json({ success: false, message: 'Branch not found' });
    res.json({ success: true, data: branch });
  } catch (error) {
    next(error);
  }
};

// @desc   Deactivate / delete branch
// @route  DELETE /api/branches/:id
// @access Private/Admin
const deleteBranch = async (req, res, next) => {
  try {
    const branch = await Branch.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!branch) return res.status(404).json({ success: false, message: 'Branch not found' });
    res.json({ success: true, message: 'Branch deactivated', data: branch });
  } catch (error) {
    next(error);
  }
};

module.exports = { createBranch, getBranches, getBranchById, updateBranch, deleteBranch };
