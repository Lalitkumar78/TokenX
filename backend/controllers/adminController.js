const User = require('../models/User');
const Token = require('../models/Token');
const Counter = require('../models/Counter');
const Feedback = require('../models/Feedback');
const { getTodayDateString } = require('../utils/tokenHelper');

// @desc   Create a staff or admin user
// @route  POST /api/admin/staff
// @access Private/Admin
const createStaff = async (req, res, next) => {
  try {
    const { name, email, phone, password, role, branch, counter } = req.body;

    if (!['staff', 'admin'].includes(role)) {
      return res.status(400).json({ success: false, message: "Role must be 'staff' or 'admin'" });
    }

    const existing = await User.findOne({ $or: [{ email }, { phone }] });
    if (existing) {
      return res.status(400).json({ success: false, message: 'User with this email or phone already exists' });
    }

    const user = await User.create({ name, email, phone, password, role, branch, counter, isVerified: true });

    if (counter) {
      await Counter.findByIdAndUpdate(counter, { assignedStaff: user._id });
    }

    res.status(201).json({ success: true, message: 'Staff account created', data: user.toSafeObject() });
  } catch (error) {
    next(error);
  }
};

// @desc   List all staff/admin users (optionally filter by branch)
// @route  GET /api/admin/staff
// @access Private/Admin
const getStaff = async (req, res, next) => {
  try {
    const filter = { role: { $in: ['staff', 'admin'] } };
    if (req.query.branch) filter.branch = req.query.branch;

    const staff = await User.find(filter).populate('branch', 'name').populate('counter', 'name');
    res.json({ success: true, count: staff.length, data: staff });
  } catch (error) {
    next(error);
  }
};

// @desc   Activate/deactivate a staff account
// @route  PUT /api/admin/staff/:id/status
// @access Private/Admin
const updateStaffStatus = async (req, res, next) => {
  try {
    const { isActive } = req.body;
    const user = await User.findByIdAndUpdate(req.params.id, { isActive }, { new: true });
    if (!user) return res.status(404).json({ success: false, message: 'Staff not found' });
    res.json({ success: true, data: user.toSafeObject() });
  } catch (error) {
    next(error);
  }
};

// @desc   Reassign staff to a different counter/branch
// @route  PUT /api/admin/staff/:id/assign
// @access Private/Admin
const assignStaff = async (req, res, next) => {
  try {
    const { branch, counter } = req.body;
    const user = await User.findByIdAndUpdate(req.params.id, { branch, counter }, { new: true });
    if (!user) return res.status(404).json({ success: false, message: 'Staff not found' });

    if (counter) {
      await Counter.findByIdAndUpdate(counter, { assignedStaff: user._id });
    }

    res.json({ success: true, data: user.toSafeObject() });
  } catch (error) {
    next(error);
  }
};

// @desc   Today's live analytics dashboard for a branch
// @route  GET /api/admin/analytics/:branchId/today
// @access Private/Admin
const getTodayAnalytics = async (req, res, next) => {
  try {
    const { branchId } = req.params;
    const today = getTodayDateString();

    const tokens = await Token.find({ branch: branchId, date: today });

    const totalTokens = tokens.length;
    const completed = tokens.filter((t) => t.status === 'completed').length;
    const waiting = tokens.filter((t) => t.status === 'waiting').length;
    const cancelled = tokens.filter((t) => t.status === 'cancelled').length;
    const noShow = tokens.filter((t) => t.status === 'no_show').length;

    const completedWithWait = tokens.filter((t) => t.status === 'completed' && t.actualWaitMinutes != null);
    const avgActualWaitMinutes =
      completedWithWait.length > 0
        ? Math.round(completedWithWait.reduce((sum, t) => sum + t.actualWaitMinutes, 0) / completedWithWait.length)
        : 0;

    res.json({
      success: true,
      data: { date: today, totalTokens, completed, waiting, cancelled, noShow, avgActualWaitMinutes },
    });
  } catch (error) {
    next(error);
  }
};

// @desc   Generate a report for a custom date range (token volumes + feedback)
// @route  GET /api/admin/reports/:branchId?from=YYYY-MM-DD&to=YYYY-MM-DD
// @access Private/Admin
const generateReport = async (req, res, next) => {
  try {
    const { branchId } = req.params;
    const { from, to } = req.query;

    if (!from || !to) {
      return res.status(400).json({ success: false, message: "'from' and 'to' date query params are required" });
    }

    const tokens = await Token.find({ branch: branchId, date: { $gte: from, $lte: to } });
    const feedbacks = await Feedback.find({ branch: branchId, createdAt: { $gte: new Date(from), $lte: new Date(to) } });

    const byDate = {};
    tokens.forEach((t) => {
      if (!byDate[t.date]) byDate[t.date] = { total: 0, completed: 0, cancelled: 0, noShow: 0 };
      byDate[t.date].total += 1;
      if (t.status === 'completed') byDate[t.date].completed += 1;
      if (t.status === 'cancelled') byDate[t.date].cancelled += 1;
      if (t.status === 'no_show') byDate[t.date].noShow += 1;
    });

    const avgRating =
      feedbacks.length > 0 ? feedbacks.reduce((sum, f) => sum + f.rating, 0) / feedbacks.length : 0;

    res.json({
      success: true,
      data: {
        branchId,
        period: { from, to },
        totalTokens: tokens.length,
        dailyBreakdown: byDate,
        feedbackCount: feedbacks.length,
        averageRating: Number(avgRating.toFixed(2)),
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createStaff,
  getStaff,
  updateStaffStatus,
  assignStaff,
  getTodayAnalytics,
  generateReport,
};
