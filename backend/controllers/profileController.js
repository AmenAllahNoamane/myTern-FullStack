const User = require("../models/User");
const {
  uploadImage,
  detectImageType,
  createSignedUrl,
  deleteFile,
} = require("../utils/storage");
const { uniqueSkills, skillKey } = require("../utils/skills");
const {
  MAX_SKILLS,
  updateDismissed,
  serializeAnalysis,
} = require("../services/skillAnalysis");

// Lien de la photo valable 24 h (durée de vie du token).
const AVATAR_URL_TTL = 60 * 60 * 24;

const EDITABLE_FIELDS = [
  "phone",
  "address",
  "city",
  "university",
  "studyLevel",
  "fieldOfStudy",
  "linkedinUrl",
  "bio",
];

const PHONE_REGEX = /^\+?[0-9 ]{8,20}$/;

const avatarUrlFor = async (profile) => {
  if (!profile?.avatarPath) return "";
  try {
    return await createSignedUrl(profile.avatarPath, AVATAR_URL_TTL);
  } catch (error) {
    console.error("Lien photo indisponible :", error.message);
    return "";
  }
};

// Réponse publique : jamais de chemins de stockage.
const serializeProfile = async (user) => {
  const profile = user.studentProfile || {};
  const cv = profile.currentCv;

  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    avatarUrl: await avatarUrlFor(profile),
    studentProfile: {
      phone: profile.phone || "",
      address: profile.address || "",
      city: profile.city || "",
      birthDate: profile.birthDate || null,
      university: profile.university || "",
      studyLevel: profile.studyLevel || "",
      fieldOfStudy: profile.fieldOfStudy || "",
      linkedinUrl: profile.linkedinUrl || "",
      bio: profile.bio || "",
      skills: profile.skills || [],
      currentCv: cv
        ? {
            originalName: cv.originalName,
            size: cv.size,
            uploadedAt: cv.uploadedAt,
          }
        : null,
      // Résultat de l'analyse du CV (US28), sans le texte brut du CV.
      ...serializeAnalysis(profile),
    },
  };
};

const findStudent = async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user || user.role !== "student") {
    res.status(403).json({ message: "Profil étudiant introuvable." });
    return null;
  }
  // Anciens comptes créés sans sous-document de profil.
  if (!user.studentProfile) user.studentProfile = {};
  return user;
};

// GET /api/profile
const getMyProfile = async (req, res, next) => {
  try {
    const user = await findStudent(req, res);
    if (!user) return;
    return res.status(200).json({ profile: await serializeProfile(user) });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/profile
const updateMyProfile = async (req, res, next) => {
  try {
    const user = await findStudent(req, res);
    if (!user) return;

    const body = req.body || {};

    if (body.fullName !== undefined) {
      const fullName = String(body.fullName).trim();
      if (fullName.length < 2 || fullName.length > 100) {
        return res.status(400).json({
          message: "Le nom complet doit contenir entre 2 et 100 caractères.",
        });
      }
      user.fullName = fullName;
    }

    for (const field of EDITABLE_FIELDS) {
      if (body[field] !== undefined) {
        user.studentProfile[field] = String(body[field] ?? "").trim();
      }
    }

    const phone = user.studentProfile.phone;
    if (phone && !PHONE_REGEX.test(phone)) {
      return res.status(400).json({
        message: "Numéro de téléphone invalide (8 à 20 chiffres, + autorisé).",
      });
    }

    const linkedin = user.studentProfile.linkedinUrl;
    if (linkedin && !/^https?:\/\/\S+$/i.test(linkedin)) {
      return res.status(400).json({
        message: "Le lien LinkedIn doit commencer par http:// ou https://.",
      });
    }

    if (body.birthDate !== undefined) {
      if (!body.birthDate) {
        user.studentProfile.birthDate = null;
      } else {
        const birthDate = new Date(body.birthDate);
        if (Number.isNaN(birthDate.getTime()) || birthDate >= new Date()) {
          return res.status(400).json({
            message: "Date de naissance invalide.",
          });
        }
        user.studentProfile.birthDate = birthDate;
      }
    }

    if (body.skills !== undefined) {
      const list = Array.isArray(body.skills)
        ? body.skills
        : String(body.skills).split(",");
      // US06 : doublons retirés sur la forme normalisée (« nodejs » = « Node.js »).
      const previous = user.studentProfile.skills || [];
      const next = uniqueSkills(
        list.map((skill) => String(skill).trim().slice(0, 60)).filter(Boolean),
        MAX_SKILLS
      );
      user.studentProfile.dismissedSkills = updateDismissed(
        user.studentProfile,
        previous,
        next
      );
      user.studentProfile.skills = next;
      // Une suggestion ajoutée n'est plus proposée.
      const nextKeys = new Set(next.map(skillKey));
      user.studentProfile.unknownSkills = (user.studentProfile.unknownSkills || []).filter(
        (skill) => !nextKeys.has(skillKey(skill))
      );
    }

    await user.save();

    return res.status(200).json({
      message: "Profil mis à jour avec succès.",
      profile: await serializeProfile(user),
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/profile/avatar
const uploadMyAvatar = async (req, res, next) => {
  let uploadedPath = null;

  try {
    if (!req.file) {
      return res.status(400).json({
        message: "Veuillez sélectionner une image.",
      });
    }

    const mimeType = detectImageType(req.file.buffer);
    if (!mimeType) {
      return res.status(400).json({
        message: "Format d'image non pris en charge (JPEG, PNG ou WebP).",
      });
    }

    const user = await findStudent(req, res);
    if (!user) return;

    const previousPath = user.studentProfile.avatarPath;

    uploadedPath = await uploadImage(
      req.file.buffer,
      req.user.id,
      "avatars",
      mimeType
    );

    user.studentProfile.avatarPath = uploadedPath;
    await user.save();
    uploadedPath = null;

    // L'ancienne photo n'est plus utilisée.
    if (previousPath) {
      deleteFile(previousPath).catch((error) =>
        console.error("Suppression ancienne photo impossible :", error.message)
      );
    }

    return res.status(200).json({
      message: "Photo de profil mise à jour.",
      avatarUrl: await avatarUrlFor(user.studentProfile),
    });
  } catch (error) {
    if (uploadedPath) {
      deleteFile(uploadedPath).catch(() => {});
    }
    next(error);
  }
};

// GET /api/profile/cv
// Lien temporaire vers le CV de profil de l'étudiant connecté.
const getMyCvUrl = async (req, res, next) => {
  try {
    const user = await findStudent(req, res);
    if (!user) return;

    const cv = user.studentProfile?.currentCv;
    if (!cv?.storagePath) {
      return res.status(404).json({
        message: "Aucun CV enregistré sur votre profil.",
      });
    }

    return res.status(200).json({
      url: await createSignedUrl(cv.storagePath),
      expiresIn: 300,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyProfile,
  updateMyProfile,
  uploadMyAvatar,
  getMyCvUrl,
};

// ---------------------------------------------------------------------------
// Profil entreprise
// ---------------------------------------------------------------------------

const COMPANY_FIELDS = [
  "sector",
  "size",
  "city",
  "website",
  "description",
  "phone",
  "address",
];

const COMPANY_LIMITS = {
  sector: 100,
  size: 40,
  city: 80,
  website: 200,
  description: 1500,
  phone: 20,
  address: 200,
};

const logoUrlFor = async (profile) => {
  if (!profile?.logoPath) return "";
  try {
    return await createSignedUrl(profile.logoPath, AVATAR_URL_TTL);
  } catch (error) {
    console.error("Lien logo indisponible :", error.message);
    return "";
  }
};

const serializeCompany = async (user) => {
  const profile = user.companyProfile || {};
  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    avatarUrl: await logoUrlFor(profile),
    companyProfile: {
      companyName: profile.companyName || "",
      ...Object.fromEntries(
        COMPANY_FIELDS.map((field) => [field, profile[field] || ""])
      ),
    },
  };
};

const findCompany = async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user || user.role !== "company") {
    res.status(403).json({ message: "Profil entreprise introuvable." });
    return null;
  }
  if (!user.companyProfile) user.companyProfile = {};
  return user;
};

const getCompanyProfile = async (req, res, next) => {
  try {
    const user = await findCompany(req, res);
    if (!user) return;
    return res.status(200).json({ profile: await serializeCompany(user) });
  } catch (error) {
    next(error);
  }
};

const updateCompanyProfile = async (req, res, next) => {
  try {
    const user = await findCompany(req, res);
    if (!user) return;

    const body = req.body || {};

    if (body.fullName !== undefined) {
      const fullName = String(body.fullName).trim();
      if (fullName.length < 2 || fullName.length > 100) {
        return res.status(400).json({
          message: "Le nom du responsable doit contenir entre 2 et 100 caractères.",
        });
      }
      user.fullName = fullName;
    }

    if (body.companyName !== undefined) {
      const companyName = String(body.companyName).trim();
      if (companyName.length < 2 || companyName.length > 120) {
        return res.status(400).json({
          message: "Le nom de l'entreprise doit contenir entre 2 et 120 caractères.",
        });
      }
      user.companyProfile.companyName = companyName;
    }

    for (const field of COMPANY_FIELDS) {
      if (body[field] === undefined) continue;
      const value = String(body[field] ?? "").trim();
      if (value.length > COMPANY_LIMITS[field]) {
        return res.status(400).json({
          message: `Le champ « ${field} » est trop long (${COMPANY_LIMITS[field]} caractères max).`,
        });
      }
      user.companyProfile[field] = value;
    }

    const { phone, website } = user.companyProfile;
    if (phone && !PHONE_REGEX.test(phone)) {
      return res.status(400).json({
        message: "Numéro de téléphone invalide (8 à 20 chiffres, + autorisé).",
      });
    }
    if (website && !/^https?:\/\/\S+$/i.test(website)) {
      return res.status(400).json({
        message: "Le site web doit commencer par http:// ou https://.",
      });
    }

    await user.save();

    return res.status(200).json({
      message: "Profil de l'entreprise mis à jour.",
      profile: await serializeCompany(user),
    });
  } catch (error) {
    next(error);
  }
};

const uploadCompanyLogo = async (req, res, next) => {
  let uploadedPath = null;
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Veuillez sélectionner une image." });
    }
    const mimeType = detectImageType(req.file.buffer);
    if (!mimeType) {
      return res.status(400).json({
        message: "Format d'image non pris en charge (JPEG, PNG ou WebP).",
      });
    }

    const user = await findCompany(req, res);
    if (!user) return;

    const previousPath = user.companyProfile.logoPath;
    uploadedPath = await uploadImage(req.file.buffer, req.user.id, "logos", mimeType);
    user.companyProfile.logoPath = uploadedPath;
    await user.save();
    uploadedPath = null;

    if (previousPath) {
      deleteFile(previousPath).catch((error) =>
        console.error("Suppression ancien logo impossible :", error.message)
      );
    }

    return res.status(200).json({
      message: "Logo mis à jour.",
      avatarUrl: await logoUrlFor(user.companyProfile),
    });
  } catch (error) {
    if (uploadedPath) deleteFile(uploadedPath).catch(() => {});
    next(error);
  }
};

// Aiguillage selon le rôle (même URL /api/profile pour tous).
const byRole = (student, company) => (req, res, next) =>
  (req.user.role === "company" ? company : student)(req, res, next);

module.exports.getProfile = byRole(getMyProfile, getCompanyProfile);
module.exports.updateProfile = byRole(updateMyProfile, updateCompanyProfile);
module.exports.uploadPicture = byRole(uploadMyAvatar, uploadCompanyLogo);
