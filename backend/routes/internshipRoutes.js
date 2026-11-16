const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

const {
  createInternship,
  getInternships,
  getMyInternships,
  getInternshipById,
} = require("../controllers/internshipController");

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

router.get(
  "/:id",
  getInternshipById
);

module.exports = router;