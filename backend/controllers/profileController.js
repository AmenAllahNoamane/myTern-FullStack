const User = require("../models/User");
const {
  uploadImage,
  detectImageType,
  createSignedUrl,
  deleteFile,
} = require("../utils/storage");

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
      user.studentProfile.skills = [
        ...new Set(list.map((skill) => String(skill).trim()).filter(Boolean)),
      ].slice(0, 30);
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
