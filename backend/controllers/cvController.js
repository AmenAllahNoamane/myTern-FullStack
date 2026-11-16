const User = require("../models/User");
const {
  uploadPdf,
  isPdf,
} = require("../utils/storage");

// POST /api/cv
const uploadMyCv = async (req, res, next) => {
  let uploadedPath = null;

  try {
    if (!req.file) {
      return res.status(400).json({
        message: "Veuillez sélectionner un fichier PDF.",
      });
    }

    if (!isPdf(req.file.buffer)) {
      return res.status(400).json({
        message: "Le fichier fourni n'est pas un PDF valide.",
      });
    }

    const user = await User.findById(req.user.id);

    if (!user || user.role !== "student") {
      return res.status(403).json({
        message: "Seuls les étudiants peuvent déposer un CV.",
      });
    }

    uploadedPath = await uploadPdf(
      req.file.buffer,
      req.user.id,
      "profile-cvs"
    );

    user.studentProfile.currentCv = {
      storagePath: uploadedPath,
      originalName: req.file.originalname,
      mimeType: "application/pdf",
      size: req.file.size,
      uploadedAt: new Date(),
    };

    await user.save();

    return res.status(200).json({
      message: "CV enregistré avec succès.",
      cv: {
        originalName: user.studentProfile.currentCv.originalName,
        size: user.studentProfile.currentCv.size,
        uploadedAt: user.studentProfile.currentCv.uploadedAt,
      },
    });
  } catch (error) {
    if (uploadedPath) {
      // Le nouveau fichier n'est pas conservé si l'enregistrement
      // des métadonnées dans MongoDB échoue.
      try {
        const { deleteFile } = require("../utils/storage");
        await deleteFile(uploadedPath);
      } catch (cleanupError) {
        console.error("Nettoyage du fichier impossible :", cleanupError.message);
      }
    }

    next(error);
  }
};

module.exports = {
  uploadMyCv,
};