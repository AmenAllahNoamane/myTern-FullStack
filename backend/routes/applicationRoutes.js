const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const upload = require("../middleware/uploadMiddleware");

const {
  createApplication,
  getMyApplications,
  getCompanyApplications,
  getApplicationCv,
  preselectApplication,
} = require("../controllers/applicationController");

router.use(protect);

// Routes étudiant.
router.post(
  "/",
  authorize("student"),
  upload.single("cv"),
  createApplication
);

router.get(
  "/student",
  authorize("student"),
  getMyApplications
);

// Routes entreprise.
router.get(
  "/company",
  authorize("company"),
  getCompanyApplications
);

router.get(
  "/:id/cv",
  authorize("company"),
  getApplicationCv
);

router.patch(
  "/:id/preselect",
  authorize("company"),
  preselectApplication
);

module.exports = router;