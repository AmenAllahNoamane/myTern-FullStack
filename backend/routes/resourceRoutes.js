const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");
const { getResources } = require("../controllers/resourceController");

// US35 : ressources de formation pour les compétences manquantes.
router.get("/", protect, authorize("student"), getResources);

module.exports = router;
