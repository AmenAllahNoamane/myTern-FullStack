const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const upload = require("../middleware/uploadMiddleware");

const {
  uploadMyCv,
  reanalyzeMyCv,
} = require("../controllers/cvController");

router.post(
  "/",
  protect,
  authorize("student"),
  upload.single("cv"),
  uploadMyCv
);

router.post("/reanalyze", protect, authorize("student"), reanalyzeMyCv);

module.exports = router;
