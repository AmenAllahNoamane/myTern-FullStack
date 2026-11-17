const errorHandler = (err, req, res, next) => {
  console.error(err);

  if (err.name === "MulterError") {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({
        message:
          err.field === "avatar"
            ? "L'image dépasse la taille maximale autorisée de 2 Mo."
            : "Le fichier dépasse la taille maximale autorisée de 5 Mo.",
      });
    }

    return res.status(400).json({
      message: "Erreur lors de l'envoi du fichier.",
    });
  }

  if (err.code === 11000) {
    return res.status(409).json({
      message: "Cette donnée existe déjà.",
    });
  }

  if (err.name === "ValidationError") {
    return res.status(400).json({
      message: err.message,
    });
  }

  if (err.name === "CastError") {
    return res.status(400).json({
      message: "Identifiant invalide.",
    });
  }

  return res.status(err.statusCode || 500).json({
    message:
      err.statusCode && err.statusCode < 500
        ? err.message
        : "Une erreur interne est survenue.",
  });
};

module.exports = errorHandler;