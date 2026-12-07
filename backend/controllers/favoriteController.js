const mongoose = require("mongoose");
const User = require("../models/User");
const Internship = require("../models/Internship");
const {
  COMPANY_PUBLIC_FIELDS,
  attachCompanyLogos,
} = require("../utils/companyPublic");
const { loadMatchProfile, attachMatches } = require("../services/matching");

const MAX_FAVORITES = 200;

const isAvailable = (internship) =>
  internship.status === "active" && new Date(internship.deadline) >= new Date();

const loadFavoriteIds = async (userId) => {
  const user = await User.findById(userId)
    .select("studentProfile.favorites")
    .lean();
  return (user?.studentProfile?.favorites || []).map(String);
};

// GET /api/favorites/ids
// Identifiants des offres favorites (affichage de l'état du cœur).
const getFavoriteIds = async (req, res, next) => {
  try {
    return res.status(200).json({ ids: await loadFavoriteIds(req.user.id) });
  } catch (error) {
    next(error);
  }
};

// GET /api/favorites
// Offres favorites, de la plus récemment ajoutée à la plus ancienne.
// Une offre clôturée ou expirée reste listée pour pouvoir être retirée.
const getFavorites = async (req, res, next) => {
  try {
    const ids = await loadFavoriteIds(req.user.id);

    const internships = await Internship.find({ _id: { $in: ids } }).populate(
      "company",
      COMPANY_PUBLIC_FIELDS
    );

    const byId = new Map(
      internships.map((internship) => [internship._id.toString(), internship])
    );

    const ordered = ids
      .slice()
      .reverse()
      .map((id) => byId.get(id))
      .filter(Boolean);

    const withLogos = await attachCompanyLogos(ordered);
    const profile = await loadMatchProfile(req.user.id);

    const favorites = withLogos.map((internship) =>
      isAvailable(internship)
        ? { ...attachMatches([internship], profile)[0], available: true }
        : {
            _id: internship._id,
            title: internship.title,
            company: internship.company,
            city: internship.city,
            type: internship.type,
            available: false,
          }
    );

    return res.status(200).json({ favorites });
  } catch (error) {
    next(error);
  }
};

// PUT /api/favorites/:internshipId
const addFavorite = async (req, res, next) => {
  try {
    const { internshipId } = req.params;

    if (!mongoose.isValidObjectId(internshipId)) {
      return res.status(404).json({ message: "Offre introuvable." });
    }

    const internship = await Internship.findById(internshipId)
      .select("status deadline")
      .lean();

    if (!internship || !isAvailable(internship)) {
      return res.status(404).json({
        message: "Cette offre n'est plus disponible.",
      });
    }

    const result = await User.updateOne(
      {
        _id: req.user.id,
        role: "student",
        [`studentProfile.favorites.${MAX_FAVORITES - 1}`]: { $exists: false },
      },
      { $addToSet: { "studentProfile.favorites": internship._id } }
    );

    if (result.matchedCount === 0) {
      return res.status(400).json({
        message: `Vous avez atteint la limite de ${MAX_FAVORITES} favoris.`,
      });
    }

    return res.status(200).json({
      message: "Offre ajoutée à vos favoris.",
      favorite: true,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/favorites/:internshipId
const removeFavorite = async (req, res, next) => {
  try {
    const { internshipId } = req.params;

    if (!mongoose.isValidObjectId(internshipId)) {
      return res.status(404).json({ message: "Offre introuvable." });
    }

    await User.updateOne(
      { _id: req.user.id, role: "student" },
      { $pull: { "studentProfile.favorites": internshipId } }
    );

    return res.status(200).json({
      message: "Offre retirée de vos favoris.",
      favorite: false,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getFavoriteIds,
  getFavorites,
  addFavorite,
  removeFavorite,
  MAX_FAVORITES,
};
