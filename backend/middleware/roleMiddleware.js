const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: "Vous n'avez pas l'autorisation d'effectuer cette action.",
      });
    }

    next();
  };
};

module.exports = authorize;