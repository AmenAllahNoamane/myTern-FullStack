const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

const {
  createInternship,
  getInternships,
  getMyInternships,
  getInternshipById,
  updateInternship,
  deleteInternship,
  generateInternshipDescription,
} = require("../controllers/internshipController");
const createRateLimiter = require("../utils/rateLimit");

// Génération IA : 10 demandes par minute et par entreprise.
const aiLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  max: 10,
  keyGenerator: (req) => req.user.id,
  message: "Trop de générations en peu de temps. Patientez une minute.",
});

router.use(protect);

// Attention : /mine doit être déclaré avant /:id.
router.get(
  "/mine",
  authorize("company"),
  getMyInternships
);

router.get(
  "/",
  authorize("student"),
  getInternships
);

router.post(
  "/",
  authorize("company"),
  createInternship
);

router.post(
  "/generate-description",
  authorize("company"),
  aiLimiter,
  generateInternshipDescription
);

router.get(
  "/:id",
  getInternshipById
);

router.patch(
  "/:id",
  authorize("company"),
  updateInternship
);

router.delete(
  "/:id",
  authorize("company"),
  deleteInternship
);

module.exports = router;