const Feedback = require('../models/Feedback');

// @desc   Submit feedback for a completed token/service
// @route  POST /api/feedback
// @access Private/Customer
const submitFeedback = async (req, res, next) => {
  try {
    const { branchId, counterId, tokenId, rating, comment, waitExperience } = req.body;

    const feedback = await Feedback.create({
      customer: req.user._id,
      branch: branchId,
      counter: counterId,
      token: tokenId,
      rating,
      comment,
      waitExperience,
    });

    res.status(201).json({ success: true, message: 'Feedback submitted', data: feedback });
  } catch (error) {
    next(error);
  }
};

// @desc   Get feedback for a branch (admin view) with average rating
// @route  GET /api/feedback/branch/:branchId
// @access Private/Admin
const getBranchFeedback = async (req, res, next) => {
  try {
    const feedbacks = await Feedback.find({ branch: req.params.branchId })
      .sort({ createdAt: -1 })
      .populate('customer', 'name')
      .populate('counter', 'name');

    const avgRating =
      feedbacks.length > 0 ? feedbacks.reduce((sum, f) => sum + f.rating, 0) / feedbacks.length : 0;

    res.json({
      success: true,
      count: feedbacks.length,
      averageRating: Number(avgRating.toFixed(2)),
      data: feedbacks,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { submitFeedback, getBranchFeedback };
