const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

const {
  createRecommendation,
  updateRecommendation,
  deleteRecommendation,
  getMyRecommendations,
  getStudentRecommendations,
  getMyInterns,
} = require("../controllers/recommendationController");

router.use(protect);

// Étudiant : recommandations reçues.
router.get("/mine", authorize("student"), getMyRecommendations);

// Entreprise : stagiaires acceptés (rédaction) et consultation d'un candidat.
router.get("/interns", authorize("company"), getMyInterns);
router.get(
  "/student/:studentId",
  authorize("company"),
  getStudentRecommendations
);
router.post("/", authorize("company"), createRecommendation);
router.patch("/:id", authorize("company"), updateRecommendation);
router.delete("/:id", authorize("company"), deleteRecommendation);

module.exports = router;
