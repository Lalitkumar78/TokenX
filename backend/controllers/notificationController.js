const Notification = require('../models/Notification');

// @desc   Get logged-in user's notifications
// @route  GET /api/notifications
// @access Private
const getMyNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50);
    res.json({ success: true, count: notifications.length, data: notifications });
  } catch (error) {
    next(error);
  }
};

// @desc   Mark a notification as read
// @route  PUT /api/notifications/:id/read
// @access Private
const markAsRead = async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { isRead: true },
      { new: true }
    );
    if (!notification) return res.status(404).json({ success: false, message: 'Notification not found' });
    res.json({ success: true, data: notification });
  } catch (error) {
    next(error);
  }
};

// @desc   Mark all notifications as read
// @route  PUT /api/notifications/read-all
// @access Private
const markAllAsRead = async (req, res, next) => {
  try {
    await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
    res.json({ success: true, message: 'All notifications marked as read' });
  } catch (error) {
    next(error);
  }
};

// Internal helper (not a route) - used by other controllers/services to push a notification
// and emit it live over the user's personal socket room.
const createNotification = async ({ userId, title, message, type, channel, relatedToken, relatedAppointment }) => {
  const { getIO } = require('../socket/socketHandler');
  const notification = await Notification.create({
    user: userId,
    title,
    message,
    type,
    channel: channel || ['in_app'],
    relatedToken,
    relatedAppointment,
  });

  try {
    getIO().to(`user:${userId}`).emit('notification:new', notification);
  } catch (err) {
    // Socket may not be initialized in some contexts (e.g. scripts/tests) - safe to ignore
  }

  return notification;
};

module.exports = { getMyNotifications, markAsRead, markAllAsRead, createNotification };
