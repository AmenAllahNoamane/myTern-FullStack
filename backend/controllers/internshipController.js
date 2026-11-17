const Internship = require("../models/Internship");

const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// Variantes accentuées : "securite" doit trouver "Sécurité" et inversement.
const ACCENT_CLASSES = {
  a: "[aàâäáã]",
  c: "[cç]",
  e: "[eéèêë]",
  i: "[iîïí]",
  o: "[oôöóõ]",
  u: "[uùûüú]",
  y: "[yÿ]",
};

// Recherche partielle, insensible à la casse et aux accents.
const looseRegex = (value) => {
  const pattern = value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .split("")
    .map((char) => ACCENT_CLASSES[char] || escapeRegex(char))
    .join("");

  return new RegExp(pattern, "i");
};

// POST /api/internships
// Réservé aux entreprises.
const createInternship = async (req, res, next) => {
  try {
    const {
      title,
      description,
      missions,
      requirements,
      requiredSkills,
      type,
      domain,
      city,
      durationValue,
      durationUnit,
      deadline,
      coverLetter = "optional",
    } = req.body;

    if (!["none", "optional", "required"].includes(coverLetter)) {
      return res.status(400).json({
        message: "Option de lettre de motivation invalide.",
      });
    }

    if (
      !title ||
      !description ||
      !type ||
      !domain ||
      !city ||
      !durationValue ||
      !durationUnit ||
      !deadline
    ) {
      return res.status(400).json({
        message: "Veuillez remplir tous les champs obligatoires.",
      });
    }

    const parsedDeadline = new Date(deadline);

    if (Number.isNaN(parsedDeadline.getTime()) || parsedDeadline <= new Date()) {
      return res.status(400).json({
        message: "La date limite doit être une date future valide.",
      });
    }

    const internship = await Internship.create({
      company: req.user.id,
      title,
      description,
      missions: missions || [],
      requirements: requirements || [],
      requiredSkills: requiredSkills || [],
      type,
      domain,
      city,
      durationValue,
      durationUnit,
      deadline: parsedDeadline,
      coverLetter,
      status: "active",
      publishedAt: new Date(),
    });

    return res.status(201).json({
      message: "Offre publiée avec succès.",
      internship,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/internships
// Liste des offres actives avec filtres et pagination.
const getInternships = async (req, res, next) => {
  try {
    const {
      type,
      city,
      domain,
      durationUnit,
      minDuration,
      maxDuration,
      skills,
      page = 1,
      limit = 9,
    } = req.query;

    const currentPage = Math.max(parseInt(page, 10) || 1, 1);
    const pageSize = Math.min(Math.max(parseInt(limit, 10) || 9, 1), 50);

    const filter = {
      status: "active",
      deadline: { $gte: new Date() },
    };

    if (type) {
      filter.type = new RegExp(`^${escapeRegex(type.trim())}$`, "i");
    }

    if (city) {
      filter.city = new RegExp(escapeRegex(city.trim()), "i");
    }

    if (domain && domain.trim()) {
      filter.domain = looseRegex(domain);
    }

    if (durationUnit) {
      if (!["week", "month"].includes(durationUnit)) {
        return res.status(400).json({
          message: "Unité de durée invalide.",
        });
      }

      filter.durationUnit = durationUnit;
    }

    if (minDuration !== undefined || maxDuration !== undefined) {
      filter.durationValue = {};

      if (minDuration !== undefined) {
        const min = Number(minDuration);
        if (!Number.isFinite(min) || min < 1) {
          return res.status(400).json({
            message: "Durée minimale invalide.",
          });
        }
        filter.durationValue.$gte = min;
      }

      if (maxDuration !== undefined) {
        const max = Number(maxDuration);
        if (!Number.isFinite(max) || max < 1) {
          return res.status(400).json({
            message: "Durée maximale invalide.",
          });
        }
        filter.durationValue.$lte = max;
      }
    }

    if (skills) {
      const skillList = skills
        .split(",")
        .map((skill) => skill.trim())
        .filter(Boolean);

      // L'offre doit contenir toutes les compétences saisies.
      if (skillList.length > 0) {
        filter.requiredSkills = {
          $all: skillList.map(looseRegex),
        };
      }
    }

    const [internships, total] = await Promise.all([
      Internship.find(filter)
        .populate("company", "fullName companyProfile.companyName")
        .sort({ publishedAt: -1 })
        .skip((currentPage - 1) * pageSize)
        .limit(pageSize),

      Internship.countDocuments(filter),
    ]);

    return res.status(200).json({
      internships,
      pagination: {
        currentPage,
        pageSize,
        totalItems: total,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/internships/mine
// Offres publiées par l'entreprise connectée.
const getMyInternships = async (req, res, next) => {
  try {
    const internships = await Internship.find({
      company: req.user.id,
    }).sort({ createdAt: -1 });

    const internshipIds = internships.map((item) => item._id);

    const Application = require("../models/Application");

    const counts = await Application.aggregate([
      {
        $match: {
          internship: { $in: internshipIds },
        },
      },
      {
        $group: {
          _id: "$internship",
          count: { $sum: 1 },
        },
      },
    ]);

    const countMap = new Map(
      counts.map((item) => [item._id.toString(), item.count])
    );

    const results = internships.map((internship) => ({
      ...internship.toObject(),
      applicationCount: countMap.get(internship._id.toString()) || 0,
    }));

    return res.status(200).json({ internships: results });
  } catch (error) {
    next(error);
  }
};

// GET /api/internships/:id
const getInternshipById = async (req, res, next) => {
  try {
    const internship = await Internship.findById(req.params.id).populate(
      "company",
      "fullName companyProfile.companyName"
    );

    if (!internship) {
      return res.status(404).json({
        message: "Offre introuvable.",
      });
    }

    // Un étudiant ne consulte que les offres actives et non expirées.
    if (req.user.role === "student") {
      if (
        internship.status !== "active" ||
        internship.deadline < new Date()
      ) {
        return res.status(404).json({
          message: "Cette offre n'est plus disponible.",
        });
      }
    }

    // Une entreprise ne peut consulter que ses propres offres.
    if (
      req.user.role === "company" &&
      internship.company._id.toString() !== req.user.id
    ) {
      return res.status(403).json({
        message: "Vous ne pouvez pas consulter cette offre.",
      });
    }

    return res.status(200).json({ internship });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createInternship,
  getInternships,
  getMyInternships,
  getInternshipById,
};