const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const { getSkillInsights } = require("../controllers/insightController");

// US34 : statistiques des compétences demandées (page étudiant).
router.get("/skills", protect, authorize("student"), getSkillInsights);

module.exports = router;
