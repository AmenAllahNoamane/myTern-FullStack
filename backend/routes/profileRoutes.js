const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const imageUpload = require("../middleware/imageUploadMiddleware");

const {
  getProfile,
  updateProfile,
  uploadPicture,
  getMyCvUrl,
} = require("../controllers/profileController");

router.use(protect);

// Étudiant : photo de profil. Entreprise : logo.
router.get("/", authorize("student", "company"), getProfile);
router.patch("/", authorize("student", "company"), updateProfile);
router.post(
  "/avatar",
  authorize("student", "company"),
  imageUpload.single("avatar"),
  uploadPicture
);
router.get("/cv", authorize("student"), getMyCvUrl);

module.exports = router;
