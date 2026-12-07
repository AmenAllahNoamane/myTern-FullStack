const Internship = require("../models/Internship");
const User = require("../models/User");
const { looseRegex } = require("../utils/regex");
const { buildSkillInsights, distinctValues } = require("../services/skillInsights");

const TREND_MONTHS = 6;

// GET /api/insights/skills?domain=&city=&top=
// US34 : classement calculé sur les offres actives, filtres domaine et ville.
const getSkillInsights = async (req, res, next) => {
  try {
    const domain = String(req.query.domain || "").trim().slice(0, 60);
    const city = String(req.query.city || "").trim().slice(0, 60);
    const top = Math.min(Math.max(parseInt(req.query.top, 10) || 10, 3), 20);
    const now = new Date();

    const filter = {};
    if (domain) filter.domain = looseRegex(domain);
    if (city) filter.city = looseRegex(city);

    const since = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (TREND_MONTHS - 1), 1));
    const fields = "requiredSkills domain city publishedAt createdAt status deadline";

    const [activeOffers, trendOffers, allActive, user] = await Promise.all([
      Internship.find({ ...filter, status: "active", deadline: { $gte: now } }).select(fields).lean(),
      // Tendances : toutes les offres publiées sur la période (actives ou clôturées).
      Internship.find({ ...filter, publishedAt: { $gte: since } }).select(fields).lean(),
      Internship.find({ status: "active", deadline: { $gte: now } }).select("domain city").lean(),
      req.user.role === "student"
        ? User.findById(req.user.id).select("studentProfile.skills").lean()
        : null,
    ]);

    return res.status(200).json({
      filters: {
        domain,
        city,
        domains: distinctValues(allActive, "domain"),
        cities: distinctValues(allActive, "city"),
      },
      ...buildSkillInsights({
        activeOffers,
        trendOffers,
        studentSkills: user?.studentProfile?.skills || [],
        top,
        months: TREND_MONTHS,
        now,
      }),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getSkillInsights };
