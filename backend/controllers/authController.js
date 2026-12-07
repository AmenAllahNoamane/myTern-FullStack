const User = require("../models/User");
const jwt = require("jsonwebtoken");
const { createSignedUrl } = require("../utils/storage");
const {
  createResetToken,
  hashToken,
  isResetTokenFormat,
} = require("../utils/tokens");
const { sendPasswordResetEmail } = require("../services/emailService");

const RESET_TOKEN_TTL_MINUTES = 30;
const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 128;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const FORGOT_PASSWORD_MESSAGE =
  "Si un compte est associé à cette adresse, un email de réinitialisation vient d'être envoyé.";

const generateToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );
};

// POST /api/auth/register
const register = async (req, res, next) => {
  try {
    const { fullName, email, password, role, companyProfile } = req.body;

    if (!fullName || !email || !password || !role) {
      return res.status(400).json({
        message: "Tous les champs obligatoires doivent être remplis.",
      });
    }

    if (!["student", "company"].includes(role)) {
      return res.status(400).json({
        message: "Rôle invalide.",
      });
    }

    // US01 : mêmes règles que l'interface, vérifiées aussi côté API.
    const normalizedEmail = String(email).trim().toLowerCase();
    const name = String(fullName).trim();

    if (name.length < 2 || name.length > 100) {
      return res.status(400).json({
        message: "Le nom complet doit contenir entre 2 et 100 caractères.",
      });
    }

    if (normalizedEmail.length > 254 || !EMAIL_PATTERN.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Veuillez saisir une adresse email valide.",
      });
    }

    if (
      typeof password !== "string" ||
      password.length < PASSWORD_MIN_LENGTH ||
      password.length > PASSWORD_MAX_LENGTH
    ) {
      return res.status(400).json({
        message: `Le mot de passe doit contenir entre ${PASSWORD_MIN_LENGTH} et ${PASSWORD_MAX_LENGTH} caractères.`,
      });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(409).json({
        message: "Cette adresse email est déjà utilisée.",
      });
    }

    const userData = {
      fullName: name,
      email: normalizedEmail,
      password,
      role,
    };

    if (role === "student") {
      userData.studentProfile = {};
    }

    if (role === "company") {
      if (!companyProfile?.companyName?.trim()) {
        return res.status(400).json({
          message: "Le nom de l'entreprise est obligatoire.",
        });
      }

      userData.companyProfile = {
        companyName: companyProfile.companyName,
      };
    }

    const user = await User.create(userData);

    const token = generateToken(user);

    return res.status(201).json({
      message: "Compte créé avec succès.",
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/login
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Email et mot de passe obligatoires.",
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    }).select("+password");

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        message: "Email ou mot de passe incorrect.",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        message: "Ce compte est désactivé.",
      });
    }

    const token = generateToken(user);

    // Photo de profil affichée dans la navigation (lien valable 24 h).
    // Étudiant : photo de profil. Entreprise : logo.
    let avatarUrl = "";
    const picturePath =
      user.studentProfile?.avatarPath || user.companyProfile?.logoPath;
    if (picturePath) {
      try {
        avatarUrl = await createSignedUrl(picturePath, 60 * 60 * 24);
      } catch (error) {
        console.error("Lien photo indisponible :", error.message);
      }
    }

    return res.status(200).json({
      message: "Connexion réussie.",
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
        avatarUrl,
      },
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/logout
// US02 : la déconnexion termine la session côté serveur. Les jetons émis
// avant cette date sont refusés par le middleware d'authentification.
const logout = async (req, res, next) => {
  try {
    await User.updateOne({ _id: req.user.id }, { $set: { sessionsRevokedAt: new Date() } });
    return res.status(200).json({ message: "Déconnexion effectuée." });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/forgot-password
// La réponse est identique que le compte existe ou non.
const forgotPassword = async (req, res, next) => {
  try {
    const email = String(req.body?.email || "").trim().toLowerCase();

    if (!email || email.length > 254 || !EMAIL_PATTERN.test(email)) {
      return res.status(400).json({
        message: "Veuillez saisir une adresse email valide.",
      });
    }

    const user = await User.findOne({ email, isActive: true });

    if (user) {
      const { token, hash } = createResetToken();

      user.passwordResetTokenHash = hash;
      user.passwordResetExpires = new Date(
        Date.now() + RESET_TOKEN_TTL_MINUTES * 60 * 1000
      );
      await user.save({ validateBeforeSave: false });

      const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");

      try {
        await sendPasswordResetEmail({
          to: user.email,
          fullName: user.fullName,
          resetUrl: `${clientUrl}/reinitialiser-mot-de-passe?token=${token}`,
          expiresInMinutes: RESET_TOKEN_TTL_MINUTES,
        });
      } catch (error) {
        console.error("Envoi de l'email de réinitialisation impossible :", error.message);

        user.passwordResetTokenHash = undefined;
        user.passwordResetExpires = undefined;
        await user.save({ validateBeforeSave: false });

        return res.status(503).json({
          message: "L'email n'a pas pu être envoyé. Veuillez réessayer plus tard.",
        });
      }
    }

    return res.status(200).json({ message: FORGOT_PASSWORD_MESSAGE });
  } catch (error) {
    next(error);
  }
};

// POST /api/auth/reset-password
// Jeton à usage unique : il est effacé dès que le mot de passe est changé.
const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body || {};

    if (!isResetTokenFormat(token)) {
      return res.status(400).json({
        message: "Ce lien de réinitialisation est invalide ou a expiré.",
      });
    }

    if (
      typeof password !== "string" ||
      password.length < PASSWORD_MIN_LENGTH ||
      password.length > PASSWORD_MAX_LENGTH
    ) {
      return res.status(400).json({
        message: `Le mot de passe doit contenir entre ${PASSWORD_MIN_LENGTH} et ${PASSWORD_MAX_LENGTH} caractères.`,
      });
    }

    const user = await User.findOne({
      passwordResetTokenHash: hashToken(token),
      passwordResetExpires: { $gt: new Date() },
      isActive: true,
    }).select("+passwordResetTokenHash +passwordResetExpires");

    if (!user) {
      return res.status(400).json({
        message: "Ce lien de réinitialisation est invalide ou a expiré.",
      });
    }

    user.password = password;
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpires = undefined;
    user.passwordChangedAt = new Date();
    await user.save();

    return res.status(200).json({
      message: "Votre mot de passe a été modifié. Vous pouvez vous connecter.",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  logout,
  forgotPassword,
  resetPassword,
  RESET_TOKEN_TTL_MINUTES,
};