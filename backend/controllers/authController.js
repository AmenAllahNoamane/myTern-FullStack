const User = require("../models/User");
const jwt = require("jsonwebtoken");
const { createSignedUrl } = require("../utils/storage");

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

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(409).json({
        message: "Cette adresse email est déjà utilisée.",
      });
    }

    const userData = {
      fullName,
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
const logout = (req, res) => {
  // Avec un JWT sans état, la déconnexion consiste à supprimer
  // le token côté client. Le token expire également après 24 heures.
  return res.status(200).json({
    message: "Déconnexion effectuée. Supprimez le token côté client.",
  });
};

module.exports = {
  register,
  login,
  logout,
};