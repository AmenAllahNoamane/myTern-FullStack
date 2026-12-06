const mongoose = require("mongoose");
const User = require("../models/User");
const Internship = require("../models/Internship");
const {
  COMPANY_PUBLIC_FIELDS,
  attachCompanyLogos,
} = require("../utils/companyPublic");

// Page publique : le nom du titulaire du compte n'est pas exposé.
const PUBLIC_PAGE_FIELDS = COMPANY_PUBLIC_FIELDS.split(" ")
  .filter((field) => field !== "fullName")
  .join(" ");

const OFFER_PUBLIC_FIELDS =
  "title type domain city durationValue durationUnit deadline requiredSkills publishedAt status";

// GET /api/companies/:id
// Accessible sans connexion : informations publiques et offres actives.
const getPublicCompany = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: "Entreprise introuvable." });
    }

    const company = await User.findOne({
      _id: req.params.id,
      role: "company",
      isActive: true,
    })
      .select(PUBLIC_PAGE_FIELDS)
      .lean();

    if (!company) {
      return res.status(404).json({ message: "Entreprise introuvable." });
    }

    const internships = await Internship.find({
      company: company._id,
      status: "active",
      deadline: { $gte: new Date() },
    })
      .select(OFFER_PUBLIC_FIELDS)
      .sort({ publishedAt: -1 })
      .limit(50)
      .lean();

    const [withLogo] = await attachCompanyLogos([{ company }]);

    return res.status(200).json({
      company: withLogo.company,
      internships,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getPublicCompany };
