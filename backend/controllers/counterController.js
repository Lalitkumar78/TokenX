const Counter = require('../models/Counter');
const Token = require('../models/Token');
const { getTodayDateString } = require('../utils/tokenHelper');

// @desc   Create a counter under a branch
// @route  POST /api/counters
// @access Private/Admin
const createCounter = async (req, res, next) => {
  try {
    const counter = await Counter.create(req.body);
    res.status(201).json({ success: true, data: counter });
  } catch (error) {
    next(error);
  }
};

// @desc   Get counters (optionally filter by branch)
// @route  GET /api/counters?branch=<id>
// @access Public
const getCounters = async (req, res, next) => {
  try {
    const filter = { isActive: true };
    if (req.query.branch) filter.branch = req.query.branch;

    const counters = await Counter.find(filter)
      .populate('assignedStaff', 'name')
      .populate('branch', 'name');

    res.json({ success: true, count: counters.length, data: counters });
  } catch (error) {
    next(error);
  }
};

// @desc   Update counter (assign staff, change status, service type)
// @route  PUT /api/counters/:id
// @access Private/Admin
const updateCounter = async (req, res, next) => {
  try {
    const counter = await Counter.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!counter) return res.status(404).json({ success: false, message: 'Counter not found' });
    res.json({ success: true, data: counter });
  } catch (error) {
    next(error);
  }
};

// @desc   Delete/deactivate counter
// @route  DELETE /api/counters/:id
// @access Private/Admin
const deleteCounter = async (req, res, next) => {
  try {
    const counter = await Counter.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!counter) return res.status(404).json({ success: false, message: 'Counter not found' });
    res.json({ success: true, message: 'Counter deactivated', data: counter });
  } catch (error) {
    next(error);
  }
};

// @desc   Get today's live queue snapshot for a counter (waiting tokens in order)
// @route  GET /api/counters/:id/queue
// @access Public
const getCounterQueue = async (req, res, next) => {
  try {
    const today = getTodayDateString();
    const counter = await Counter.findById(req.params.id);
    if (!counter) return res.status(404).json({ success: false, message: 'Counter not found' });

    const waitingTokens = await Token.find({
      counter: req.params.id,
      date: today,
      status: 'waiting',
    })
      .sort({ priority: -1, tokenNumber: 1 }) // emergency-type priorities float up
      .populate('customer', 'name phone');

    res.json({
      success: true,
      data: {
        currentlyServing: counter.currentTokenNumber,
        waitingCount: waitingTokens.length,
        queue: waitingTokens,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { createCounter, getCounters, updateCounter, deleteCounter, getCounterQueue };
