const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

const {
  getNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
} = require("../controllers/notificationController");

router.use(protect, authorize("student", "company"));

router.get("/", getNotifications);
router.get("/unread-count", getUnreadCount);
// Attention : /read-all doit être déclaré avant /:id/read.
router.patch("/read-all", markAllAsRead);
router.patch("/:id/read", markAsRead);

module.exports = router;
