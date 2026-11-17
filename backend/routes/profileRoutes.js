const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const imageUpload = require("../middleware/imageUploadMiddleware");

const {
  getMyProfile,
  updateMyProfile,
  uploadMyAvatar,
  getMyCvUrl,
} = require("../controllers/profileController");

router.use(protect, authorize("student"));

router.get("/", getMyProfile);
router.patch("/", updateMyProfile);
router.post("/avatar", imageUpload.single("avatar"), uploadMyAvatar);
router.get("/cv", getMyCvUrl);

module.exports = router;
