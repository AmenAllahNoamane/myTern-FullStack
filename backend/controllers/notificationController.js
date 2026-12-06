const mongoose = require("mongoose");
const Notification = require("../models/Notification");

const countUnread = (userId) =>
  Notification.countDocuments({ recipient: userId, readAt: null });

// GET /api/notifications?page=1&limit=20&unread=true
const getNotifications = async (req, res, next) => {
  try {
    const currentPage = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const pageSize = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 50);

    const filter = { recipient: req.user.id };
    if (req.query.unread === "true") filter.readAt = null;

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(filter)
        .select("-recipient")
        .sort({ createdAt: -1 })
        .skip((currentPage - 1) * pageSize)
        .limit(pageSize)
        .lean(),
      Notification.countDocuments(filter),
      countUnread(req.user.id),
    ]);

    return res.status(200).json({
      notifications,
      unreadCount,
      pagination: {
        currentPage,
        pageSize,
        totalItems: total,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/notifications/unread-count
const getUnreadCount = async (req, res, next) => {
  try {
    return res.status(200).json({ unreadCount: await countUnread(req.user.id) });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/notifications/:id/read
// Seul le destinataire peut marquer sa notification comme lue.
const markAsRead = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Notification introuvable." });
    }

    const notification = await Notification.findOne({
      _id: req.params.id,
      recipient: req.user.id,
    });

    if (!notification) {
      return res.status(404).json({ message: "Notification introuvable." });
    }

    if (!notification.readAt) {
      notification.readAt = new Date();
      await notification.save();
    }

    return res.status(200).json({
      notification,
      unreadCount: await countUnread(req.user.id),
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/notifications/read-all
const markAllAsRead = async (req, res, next) => {
  try {
    const result = await Notification.updateMany(
      { recipient: req.user.id, readAt: null },
      { $set: { readAt: new Date() } }
    );

    return res.status(200).json({
      message: "Toutes les notifications sont marquées comme lues.",
      updated: result.modifiedCount,
      unreadCount: 0,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
};
