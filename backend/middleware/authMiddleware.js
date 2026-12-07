const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Authentification requise.",
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id).select(
      "_id role isActive passwordChangedAt sessionsRevokedAt"
    );

    if (!user || !user.isActive) {
      return res.status(401).json({
        message: "Compte inexistant ou désactivé.",
      });
    }

    // Jeton émis avant un changement de mot de passe : session révoquée.
    if (
      user.passwordChangedAt &&
      decoded.iat * 1000 < user.passwordChangedAt.getTime() - 1000
    ) {
      return res.status(401).json({
        message: "Session expirée : veuillez vous reconnecter.",
      });
    }

    // Jeton émis avant une déconnexion : session terminée.
    if (
      user.sessionsRevokedAt &&
      decoded.iat * 1000 < user.sessionsRevokedAt.getTime() - 1000
    ) {
      return res.status(401).json({
        message: "Session terminée : veuillez vous reconnecter.",
      });
    }

    req.user = {
      id: user._id.toString(),
      role: user.role,
    };

    next();
  } catch (error) {
    return res.status(401).json({
      message: "Session invalide ou expirée.",
    });
  }
};

module.exports = protect;