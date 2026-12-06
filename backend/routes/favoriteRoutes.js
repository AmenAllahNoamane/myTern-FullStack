const express = require("express");
const router = express.Router();

const protect = require("../middleware/authMiddleware");
const authorize = require("../middleware/roleMiddleware");

const {
  getFavoriteIds,
  getFavorites,
  addFavorite,
  removeFavorite,
} = require("../controllers/favoriteController");

router.use(protect, authorize("student"));

router.get("/", getFavorites);
router.get("/ids", getFavoriteIds);
router.put("/:internshipId", addFavorite);
router.delete("/:internshipId", removeFavorite);

module.exports = router;
