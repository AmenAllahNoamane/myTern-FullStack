const Internship = require("../models/Internship");
const Application = require("../models/Application");
const User = require("../models/User");
const { sanitizeRichText, toPlainText } = require("../utils/richText");
const {
  COMPANY_PUBLIC_FIELDS,
  attachCompanyLogos,
} = require("../utils/companyPublic");
const { notifyNewOffer } = require("../services/notificationService");
const { loadMatchProfile, attachMatches } = require("../services/matching");
const {
  generateOfferDescription,
  normalizeOfferFields,
} = require("../services/aiService");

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
const toList = (value) =>
  Array.isArray(value)
    ? value.map((item) => String(item).trim()).filter(Boolean)
    : [];

// Valide et normalise les champs d'une offre (création ou modification).
// En modification, seuls les champs envoyés sont contrôlés.
const buildInternshipData = (body, { partial = false, current } = {}) => {
  const data = {};
  const has = (field) => body[field] !== undefined;
  const requiredText = ["title", "type", "domain", "city"];

  for (const field of requiredText) {
    if (!partial || has(field)) {
      const value = String(body[field] ?? "").trim();
      if (!value) return { error: "Veuillez remplir tous les champs obligatoires." };
      data[field] = value;
    }
  }

  if (data.title && (data.title.length < 3 || data.title.length > 150)) {
    return { error: "Le titre doit contenir entre 3 et 150 caractères." };
  }

  if (!partial || has("description")) {
    const description = sanitizeRichText(body.description);
    if (!toPlainText(description)) {
      return { error: "La description est obligatoire." };
    }
    data.description = description;
  }

  if (!partial || has("durationValue")) {
    const durationValue = Number(body.durationValue);
    if (!Number.isFinite(durationValue) || durationValue < 1) {
      return { error: "La durée doit être supérieure ou égale à 1." };
    }
    data.durationValue = durationValue;
  }

  if (!partial || has("durationUnit")) {
    if (!["week", "month"].includes(body.durationUnit)) {
      return { error: "Unité de durée invalide." };
    }
    data.durationUnit = body.durationUnit;
  }

  if (!partial || has("deadline")) {
    const deadline = new Date(body.deadline);
    const unchanged =
      current && deadline.getTime() === new Date(current.deadline).getTime();
    if (
      Number.isNaN(deadline.getTime()) ||
      (!unchanged && deadline <= new Date())
    ) {
      return { error: "La date limite doit être une date future valide." };
    }
    data.deadline = deadline;
  }

  if (!partial || has("coverLetter")) {
    const coverLetter = body.coverLetter ?? "optional";
    if (!["none", "optional", "required"].includes(coverLetter)) {
      return { error: "Option de lettre de motivation invalide." };
    }
    data.coverLetter = coverLetter;
  }

  for (const field of ["missions", "requirements", "requiredSkills"]) {
    if (!partial || has(field)) data[field] = toList(body[field]);
  }

  if (partial && has("status")) {
    if (!["active", "closed"].includes(body.status)) {
      return { error: "Statut d'offre invalide." };
    }
    data.status = body.status;
  }

  return { data };
};

// Charge une offre appartenant à l'entreprise connectée.
const findOwnInternship = async (req, res) => {
  const internship = await Internship.findById(req.params.id);

  if (!internship) {
    res.status(404).json({ message: "Offre introuvable." });
    return null;
  }

  if (internship.company.toString() !== req.user.id) {
    res.status(403).json({ message: "Vous ne pouvez pas modifier cette offre." });
    return null;
  }

  return internship;
};

const createInternship = async (req, res, next) => {
  try {
    const { data, error } = buildInternshipData(req.body || {});

    if (error) {
      return res.status(400).json({ message: error });
    }

    const internship = await Internship.create({
      ...data,
      company: req.user.id,
      status: "active",
      publishedAt: new Date(),
    });

    const company = await User.findById(req.user.id)
      .select("fullName companyProfile.companyName")
      .lean();

    // Envoi en arrière-plan : la publication n'attend pas les notifications.
    notifyNewOffer({
      internship,
      companyName: company?.companyProfile?.companyName || company?.fullName,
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
      q,
      page = 1,
      limit = 9,
    } = req.query;

    const currentPage = Math.max(parseInt(page, 10) || 1, 1);
    const pageSize = Math.min(Math.max(parseInt(limit, 10) || 9, 1), 50);

    const filter = {
      status: "active",
      deadline: { $gte: new Date() },
    };

    // Recherche libre : titre, description, domaine, ville, type,
    // compétences et nom de l'entreprise (insensible aux accents).
    const search = String(q || "").trim().slice(0, 100);
    if (search) {
      const pattern = looseRegex(search);
      const companyIds = await User.find({
        role: "company",
        "companyProfile.companyName": pattern,
      }).distinct("_id");

      filter.$or = [
        { title: pattern },
        { description: pattern },
        { domain: pattern },
        { city: pattern },
        { type: pattern },
        { requiredSkills: pattern },
        { company: { $in: companyIds } },
      ];
    }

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
        .populate("company", COMPANY_PUBLIC_FIELDS)
        .sort({ publishedAt: -1 })
        .skip((currentPage - 1) * pageSize)
        .limit(pageSize),

      Internship.countDocuments(filter),
    ]);

    // US29 : score de compatibilité de l'étudiant connecté pour chaque offre.
    let results = await attachCompanyLogos(internships);
    if (req.user?.role === "student") {
      results = attachMatches(results, await loadMatchProfile(req.user.id));
    }

    return res.status(200).json({
      internships: results,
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
      COMPANY_PUBLIC_FIELDS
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

    let [withLogo] = await attachCompanyLogos([internship]);
    // US29 / US31 : score, compétences acquises et manquantes.
    if (req.user.role === "student") {
      [withLogo] = attachMatches([withLogo], await loadMatchProfile(req.user.id));
    }
    return res.status(200).json({ internship: withLogo });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/internships/:id
// Modification (et clôture / réouverture) par l'entreprise propriétaire.
const updateInternship = async (req, res, next) => {
  try {
    const internship = await findOwnInternship(req, res);
    if (!internship) return;

    const { data, error } = buildInternshipData(req.body || {}, {
      partial: true,
      current: internship,
    });

    if (error) {
      return res.status(400).json({ message: error });
    }

    // Réouvrir une offre exige une date limite encore valable.
    const nextDeadline = data.deadline || internship.deadline;
    if (data.status === "active" && nextDeadline <= new Date()) {
      return res.status(400).json({
        message:
          "La date limite est dépassée : modifiez-la avant de réouvrir l'offre.",
      });
    }

    internship.set(data);
    await internship.save();

    const message =
      Object.keys(data).length === 1 && data.status
        ? data.status === "closed"
          ? "Offre clôturée : elle n'accepte plus de candidatures."
          : "Offre réouverte aux candidatures."
        : "Offre mise à jour avec succès.";

    return res.status(200).json({ message, internship });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/internships/:id
// Une offre ayant reçu des candidatures ne peut pas être supprimée :
// les étudiants doivent pouvoir continuer à suivre leur candidature.
const deleteInternship = async (req, res, next) => {
  try {
    const internship = await findOwnInternship(req, res);
    if (!internship) return;

    const applicationCount = await Application.countDocuments({
      internship: internship._id,
    });

    if (applicationCount > 0) {
      return res.status(409).json({
        message: `Cette offre a reçu ${applicationCount} candidature${
          applicationCount > 1 ? "s" : ""
        } : clôturez-la plutôt que de la supprimer.`,
        applicationCount,
      });
    }

    await internship.deleteOne();

    return res.status(200).json({ message: "Offre supprimée." });
  } catch (error) {
    next(error);
  }
};

// POST /api/internships/generate-description
// Rédaction d'une proposition de description par IA (modifiable ensuite).
const generateInternshipDescription = async (req, res, next) => {
  try {
    const company = await User.findById(req.user.id)
      .select("companyProfile.companyName")
      .lean();

    const fields = normalizeOfferFields(
      req.body || {},
      company?.companyProfile?.companyName
    );

    const description = await generateOfferDescription(fields);

    return res.status(200).json({ description });
  } catch (error) {
    if (error.name === "AiServiceError") {
      return res.status(error.statusCode).json({ message: error.message });
    }
    next(error);
  }
};

module.exports = {
  generateInternshipDescription,
  updateInternship,
  deleteInternship,
  createInternship,
  getInternships,
  getMyInternships,
  getInternshipById,
};