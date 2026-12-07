const User = require("../models/User");
// Appels via l'objet module pour pouvoir les remplacer dans les tests.
const storage = require("../utils/storage");
const {
  analyzeIntoProfile,
  serializeAnalysis,
} = require("../services/skillAnalysis");

const analysisMessage = (status) =>
  status === "done"
    ? "CV enregistré et analysé."
    : "CV enregistré. L'analyse automatique est indisponible pour le moment : vous pouvez saisir vos compétences à la main ou réessayer plus tard.";

const analysisPayload = (profile) => ({
  ...serializeAnalysis(profile),
  skills: profile.skills || [],
});

// POST /api/cv
const uploadMyCv = async (req, res, next) => {
  let uploadedPath = null;
  let saved = false;

  try {
    if (!req.file) {
      return res.status(400).json({
        message: "Veuillez sélectionner un fichier PDF.",
      });
    }

    if (!storage.isPdf(req.file.buffer)) {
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

    uploadedPath = await storage.uploadPdf(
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

    // US28 : analyse par le cv-service. Ne lève jamais d'erreur :
    // si le service est indisponible, analysisStatus vaut "failed".
    const status = await analyzeIntoProfile(
      user.studentProfile,
      req.file.buffer,
      req.file.originalname
    );

    await user.save();
    saved = true;

    return res.status(200).json({
      message: analysisMessage(status),
      cv: {
        originalName: user.studentProfile.currentCv.originalName,
        size: user.studentProfile.currentCv.size,
        uploadedAt: user.studentProfile.currentCv.uploadedAt,
      },
      analysis: analysisPayload(user.studentProfile),
    });
  } catch (error) {
    if (uploadedPath && !saved) {
      // Le nouveau fichier n'est pas conservé si l'enregistrement
      // des métadonnées dans MongoDB échoue.
      try {
        await storage.deleteFile(uploadedPath);
      } catch (cleanupError) {
        console.error("Nettoyage du fichier impossible :", cleanupError.message);
      }
    }

    next(error);
  }
};

// POST /api/cv/reanalyze : relance l'analyse du CV de profil actuel (US06).
const reanalyzeMyCv = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user || user.role !== "student") {
      return res.status(403).json({
        message: "Seuls les étudiants peuvent analyser un CV.",
      });
    }

    const cv = user.studentProfile?.currentCv;
    if (!cv?.storagePath) {
      return res.status(404).json({
        message: "Aucun CV à analyser. Déposez d'abord votre CV.",
      });
    }

    let buffer;
    try {
      buffer = await storage.downloadFile(cv.storagePath);
    } catch (error) {
      console.error("Réanalyse : téléchargement impossible :", error.message);
      return res.status(502).json({
        message: "Impossible de récupérer votre CV pour l'analyser.",
      });
    }

    const status = await analyzeIntoProfile(user.studentProfile, buffer, cv.originalName);
    await user.save();

    return res.status(200).json({
      message:
        status === "done"
          ? "CV réanalysé."
          : "L'analyse automatique est indisponible pour le moment. Réessayez plus tard.",
      analysis: analysisPayload(user.studentProfile),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  uploadMyCv,
  reanalyzeMyCv,
};
