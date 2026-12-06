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
  getApplicationCoverLetter,
  preselectApplication,
  updateApplicationStatus,
  cancelApplication,
} = require("../controllers/applicationController");

router.use(protect);

// Routes étudiant.
router.post(
  "/",
  authorize("student"),
  upload.fields([
    { name: "cv", maxCount: 1 },
    { name: "coverLetter", maxCount: 1 },
  ]),
  createApplication
);

router.get(
  "/student",
  authorize("student"),
  getMyApplications
);

router.patch(
  "/:id/cancel",
  authorize("student"),
  cancelApplication
);

// Routes entreprise.
router.get(
  "/company",
  authorize("company"),
  getCompanyApplications
);

// Fichiers : l'entreprise destinataire ou l'étudiant auteur.
router.get(
  "/:id/cv",
  authorize("company", "student"),
  getApplicationCv
);

router.get(
  "/:id/cover-letter",
  authorize("company", "student"),
  getApplicationCoverLetter
);

router.patch(
  "/:id/status",
  authorize("company"),
  updateApplicationStatus
);

router.patch(
  "/:id/preselect",
  authorize("company"),
  preselectApplication
);

module.exports = router;