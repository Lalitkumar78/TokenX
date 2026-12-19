const Token = require('../models/Token');
const Counter = require('../models/Counter');
const Branch = require('../models/Branch');
const { buildDisplayCode, generateQRCode, getTodayDateString } = require('../utils/tokenHelper');
const { getIO } = require('../socket/socketHandler');
const { estimateWaitTime } = require('../ai/waitTimePredictor');

// @desc   Book a new token for today
// @route  POST /api/tokens
// @access Private/Customer
const bookToken = async (req, res, next) => {
  try {
    const { counterId, priority } = req.body;
    const today = getTodayDateString();

    const counter = await Counter.findById(counterId).populate('branch');
    if (!counter || !counter.isActive) {
      return res.status(404).json({ success: false, message: 'Counter not found or inactive' });
    }

    // Prevent duplicate active token for the same customer at the same counter/day
    const existing = await Token.findOne({
      customer: req.user._id,
      counter: counterId,
      date: today,
      status: { $in: ['waiting', 'called', 'serving'] },
    });
    if (existing) {
      return res.status(400).json({
        success: false,
        message: 'You already have an active token for this counter today',
        data: existing,
      });
    }

    // Determine next sequential token number for this counter today
    const lastToken = await Token.findOne({ counter: counterId, date: today }).sort({ tokenNumber: -1 });
    const tokenNumber = lastToken ? lastToken.tokenNumber + 1 : 1;
    const displayCode = buildDisplayCode(counter.name, tokenNumber);

    const waitingCount = await Token.countDocuments({ counter: counterId, date: today, status: 'waiting' });
    const estimatedWaitMinutes = await estimateWaitTime({
      branchId: counter.branch._id,
      counterId,
      waitingCount,
      avgServiceTimeMinutes: counter.avgServiceTimeMinutes || counter.branch.avgServiceTimeMinutes,
    });

    const token = await Token.create({
      tokenNumber,
      displayCode,
      customer: req.user._id,
      branch: counter.branch._id,
      counter: counterId,
      serviceType: counter.serviceType,
      priority: priority || 'normal',
      estimatedWaitMinutes,
      date: today,
    });

    const qrCode = await generateQRCode({ tokenId: token._id, displayCode, date: today });
    token.qrCode = qrCode;
    await token.save();

    // Notify everyone watching this counter's live queue
    getIO().to(`counter:${counterId}`).emit('queue:updated', { counterId, event: 'token_booked' });

    res.status(201).json({ success: true, message: 'Token booked successfully', data: token });
  } catch (error) {
    next(error);
  }
};

// @desc   Get logged-in customer's tokens for today + upcoming
// @route  GET /api/tokens/mine
// @access Private/Customer
const getMyTokens = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = { customer: req.user._id };
    if (status) filter.status = status;

    const tokens = await Token.find(filter)
      .sort({ createdAt: -1 })
      .populate('branch', 'name city')
      .populate('counter', 'name serviceType');

    res.json({ success: true, count: tokens.length, data: tokens });
  } catch (error) {
    next(error);
  }
};

// @desc   Get a single token with live position in queue
// @route  GET /api/tokens/:id
// @access Private
const getTokenById = async (req, res, next) => {
  try {
    const token = await Token.findById(req.params.id)
      .populate('branch', 'name city')
      .populate('counter', 'name serviceType currentTokenNumber');

    if (!token) return res.status(404).json({ success: false, message: 'Token not found' });

    let positionInQueue = null;
    if (token.status === 'waiting') {
      positionInQueue = await Token.countDocuments({
        counter: token.counter._id,
        date: token.date,
        status: 'waiting',
        tokenNumber: { $lt: token.tokenNumber },
      });
    }

    res.json({ success: true, data: { ...token.toObject(), positionInQueue } });
  } catch (error) {
    next(error);
  }
};

// @desc   Cancel a token
// @route  PUT /api/tokens/:id/cancel
// @access Private/Customer
const cancelToken = async (req, res, next) => {
  try {
    const token = await Token.findById(req.params.id);
    if (!token) return res.status(404).json({ success: false, message: 'Token not found' });

    if (String(token.customer) !== String(req.user._id) && req.user.role === 'customer') {
      return res.status(403).json({ success: false, message: 'Not authorized to cancel this token' });
    }

    if (!['waiting', 'called'].includes(token.status)) {
      return res.status(400).json({ success: false, message: `Cannot cancel a token with status '${token.status}'` });
    }

    token.status = 'cancelled';
    await token.save();

    getIO().to(`counter:${token.counter}`).emit('queue:updated', { counterId: token.counter, event: 'token_cancelled' });

    res.json({ success: true, message: 'Token cancelled', data: token });
  } catch (error) {
    next(error);
  }
};

// @desc   Reschedule: cancels today's token and books a fresh one at same counter
// @route  PUT /api/tokens/:id/reschedule
// @access Private/Customer
const rescheduleToken = async (req, res, next) => {
  try {
    const token = await Token.findById(req.params.id).populate('counter');
    if (!token) return res.status(404).json({ success: false, message: 'Token not found' });

    if (!['waiting', 'called'].includes(token.status)) {
      return res.status(400).json({ success: false, message: `Cannot reschedule a token with status '${token.status}'` });
    }

    token.status = 'cancelled';
    await token.save();

    req.body.counterId = String(token.counter._id);
    return bookToken(req, res, next);
  } catch (error) {
    next(error);
  }
};

// @desc   Customer QR check-in on arrival
// @route  PUT /api/tokens/:id/checkin
// @access Private/Customer
const checkInToken = async (req, res, next) => {
  try {
    const token = await Token.findById(req.params.id);
    if (!token) return res.status(404).json({ success: false, message: 'Token not found' });

    token.isCheckedIn = true;
    token.checkedInAt = new Date();
    await token.save();

    res.json({ success: true, message: 'Checked in successfully', data: token });
  } catch (error) {
    next(error);
  }
};

// ---------------------- STAFF ACTIONS ----------------------

// @desc   Call the next waiting token on staff's counter
// @route  POST /api/tokens/counter/:counterId/call-next
// @access Private/Staff
const callNextToken = async (req, res, next) => {
  try {
    const { counterId } = req.params;
    const today = getTodayDateString();

    const nextToken = await Token.findOne({ counter: counterId, date: today, status: 'waiting' })
      .sort({ priority: -1, tokenNumber: 1 })
      .populate('customer', 'name phone');

    if (!nextToken) {
      return res.status(404).json({ success: false, message: 'No waiting tokens in queue' });
    }

    nextToken.status = 'called';
    nextToken.calledAt = new Date();
    await nextToken.save();

    await Counter.findByIdAndUpdate(counterId, { currentTokenNumber: nextToken.tokenNumber });

    getIO().to(`counter:${counterId}`).emit('queue:token_called', {
      counterId,
      tokenId: nextToken._id,
      displayCode: nextToken.displayCode,
      customerName: nextToken.customer.name,
    });

    res.json({ success: true, message: 'Next token called', data: nextToken });
  } catch (error) {
    next(error);
  }
};

// @desc   Staff marks a called token as currently being served
// @route  PUT /api/tokens/:id/start-serving
// @access Private/Staff
const startServing = async (req, res, next) => {
  try {
    const token = await Token.findById(req.params.id);
    if (!token) return res.status(404).json({ success: false, message: 'Token not found' });

    token.status = 'serving';
    token.servedStartAt = new Date();
    await token.save();

    res.json({ success: true, data: token });
  } catch (error) {
    next(error);
  }
};

// @desc   Staff skips a token (customer not ready) - goes to back of queue
// @route  PUT /api/tokens/:id/skip
// @access Private/Staff
const skipToken = async (req, res, next) => {
  try {
    const token = await Token.findById(req.params.id);
    if (!token) return res.status(404).json({ success: false, message: 'Token not found' });

    token.status = 'skipped';
    await token.save();

    getIO().to(`counter:${token.counter}`).emit('queue:updated', { counterId: token.counter, event: 'token_skipped' });

    res.json({ success: true, message: 'Token skipped', data: token });
  } catch (error) {
    next(error);
  }
};

// @desc   Staff re-queues a previously skipped/held token to the back of the line
// @route  PUT /api/tokens/:id/requeue
// @access Private/Staff
const requeueToken = async (req, res, next) => {
  try {
    const token = await Token.findById(req.params.id);
    if (!token) return res.status(404).json({ success: false, message: 'Token not found' });

    const lastToken = await Token.findOne({ counter: token.counter, date: token.date }).sort({ tokenNumber: -1 });
    token.tokenNumber = lastToken.tokenNumber + 1;
    token.status = 'waiting';
    await token.save();

    getIO().to(`counter:${token.counter}`).emit('queue:updated', { counterId: token.counter, event: 'token_requeued' });

    res.json({ success: true, message: 'Token re-queued', data: token });
  } catch (error) {
    next(error);
  }
};

// @desc   Staff marks service completed
// @route  PUT /api/tokens/:id/complete
// @access Private/Staff
const completeToken = async (req, res, next) => {
  try {
    const token = await Token.findById(req.params.id);
    if (!token) return res.status(404).json({ success: false, message: 'Token not found' });

    token.status = 'completed';
    token.completedAt = new Date();
    if (token.bookedAt) {
      token.actualWaitMinutes = Math.round((token.completedAt - token.bookedAt) / 60000);
    }
    await token.save();

    getIO().to(`counter:${token.counter}`).emit('queue:updated', { counterId: token.counter, event: 'token_completed' });

    res.json({ success: true, message: 'Token marked as completed', data: token });
  } catch (error) {
    next(error);
  }
};

// @desc   Staff view of full queue for their counter (all statuses, today)
// @route  GET /api/tokens/counter/:counterId/today
// @access Private/Staff
const getTodayQueueForStaff = async (req, res, next) => {
  try {
    const today = getTodayDateString();
    const tokens = await Token.find({ counter: req.params.counterId, date: today })
      .sort({ tokenNumber: 1 })
      .populate('customer', 'name phone');

    res.json({ success: true, count: tokens.length, data: tokens });
  } catch (error) {
    next(error);
  }
};

module.exports = {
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
};
