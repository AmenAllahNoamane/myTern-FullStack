const { getResourcesForSkills } = require("../services/resourceService");

// GET /api/resources?skills=React,Docker
const getResources = async (req, res, next) => {
  try {
    const raw = Array.isArray(req.query.skills)
      ? req.query.skills.join(",")
      : String(req.query.skills || "");
    const skills = raw
      .split(",")
      .map((skill) => skill.trim().slice(0, 60))
      .filter(Boolean);

    return res.status(200).json({ items: await getResourcesForSkills(skills) });
  } catch (error) {
    next(error);
  }
};

module.exports = { getResources };
