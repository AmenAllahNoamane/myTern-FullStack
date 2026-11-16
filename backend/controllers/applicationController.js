const Application = require("../models/Application");
const Internship = require("../models/Internship");
const User = require("../models/User");

const {
  uploadPdf,
  createSignedUrl,
  isPdf,
  deleteFile,
} = require("../utils/storage");

// POST /api/applications
const createApplication = async (req, res, next) => {
  let uploadedPath = null;

  try {
    const { internshipId } = req.body;

    if (!internshipId) {
      return res.status(400).json({
        message: "Identifiant de l'offre obligatoire.",
      });
    }

    const internship = await Internship.findById(internshipId);

    if (!internship) {
      return res.status(404).json({
        message: "Offre introuvable.",
      });
    }

    if (
      internship.status !== "active" ||
      internship.deadline < new Date()
    ) {
      return res.status(400).json({
        message: "Cette offre n'accepte plus de candidatures.",
      });
    }

    const student = await User.findById(req.user.id);

    if (!student || student.role !== "student") {
      return res.status(403).json({
        message: "Seuls les étudiants peuvent postuler.",
      });
    }

    let cvSnapshot;

    // Cas 1 : l'étudiant transmet un autre CV.
    if (req.file) {
      if (!isPdf(req.file.buffer)) {
        return res.status(400).json({
          message: "Le fichier fourni n'est pas un PDF valide.",
        });
      }

      uploadedPath = await uploadPdf(
        req.file.buffer,
        req.user.id,
        `application-cvs/${internship._id}`
      );

      cvSnapshot = {
        storagePath: uploadedPath,
        originalName: req.file.originalname,
        mimeType: "application/pdf",
        size: req.file.size,
        source: "other",
      };
    } else {
      // Cas 2 : l'étudiant utilise son CV de profil.
      const profileCv = student.studentProfile?.currentCv;

      if (!profileCv) {
        return res.status(400).json({
          message: "Veuillez d'abord déposer un CV ou joindre un autre CV.",
        });
      }

      cvSnapshot = {
        storagePath: profileCv.storagePath,
        originalName: profileCv.originalName,
        mimeType: profileCv.mimeType,
        size: profileCv.size,
        source: "profile",
      };
    }

    const application = await Application.create({
      student: student._id,
      internship: internship._id,
      company: internship.company,
      cvSnapshot,
      status: "pending",
      appliedAt: new Date(),
      statusUpdatedAt: new Date(),
    });

    return res.status(201).json({
      message: "Candidature envoyée avec succès.",
      application,
    });
  } catch (error) {
    if (uploadedPath) {
      try {
        await deleteFile(uploadedPath);
      } catch (cleanupError) {
        console.error("Nettoyage du CV impossible :", cleanupError.message);
      }
    }

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Vous avez déjà postulé à cette offre.",
      });
    }

    next(error);
  }
};

// GET /api/applications/student
const getMyApplications = async (req, res, next) => {
  try {
    const applications = await Application.find({
      student: req.user.id,
    })
      .populate({
        path: "internship",
        select: "title city type durationValue durationUnit status deadline",
      })
      .populate({
        path: "company",
        select: "fullName companyProfile.companyName",
      })
      .sort({ appliedAt: -1 });

    return res.status(200).json({ applications });
  } catch (error) {
    next(error);
  }
};

// GET /api/applications/company
const getCompanyApplications = async (req, res, next) => {
  try {
    const filter = {
      company: req.user.id,
    };

    if (req.query.internshipId) {
      filter.internship = req.query.internshipId;
    }

    const applications = await Application.find(filter)
      .populate({
        path: "student",
        select: "fullName email studentProfile.skills",
      })
      .populate({
        path: "internship",
        select: "title city type durationValue durationUnit",
      })
      .sort({ appliedAt: -1 });

    return res.status(200).json({ applications });
  } catch (error) {
    next(error);
  }
};

// GET /api/applications/:id/cv
// Seule l'entreprise propriétaire de la candidature peut obtenir le lien.
const getApplicationCv = async (req, res, next) => {
  try {
    const application = await Application.findById(req.params.id);

    if (!application) {
      return res.status(404).json({
        message: "Candidature introuvable.",
      });
    }

    if (application.company.toString() !== req.user.id) {
      return res.status(403).json({
        message: "Vous n'avez pas accès à ce CV.",
      });
    }

    const signedUrl = await createSignedUrl(
      application.cvSnapshot.storagePath
    );

    return res.status(200).json({
      url: signedUrl,
      expiresIn: 300,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/applications/:id/preselect
const preselectApplication = async (req, res, next) => {
  try {
    const application = await Application.findById(req.params.id);

    if (!application) {
      return res.status(404).json({
        message: "Candidature introuvable.",
      });
    }

    if (application.company.toString() !== req.user.id) {
      return res.status(403).json({
        message: "Vous ne pouvez pas modifier cette candidature.",
      });
    }

    if (application.status !== "pending") {
      return res.status(400).json({
        message: "Seules les candidatures en attente peuvent être présélectionnées.",
      });
    }

    application.status = "preselected";
    application.statusUpdatedAt = new Date();

    application.statusHistory.push({
      status: "preselected",
      changedAt: new Date(),
      changedBy: req.user.id,
    });

    await application.save();

    return res.status(200).json({
      message: "Candidat présélectionné avec succès.",
      application,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createApplication,
  getMyApplications,
  getCompanyApplications,
  getApplicationCv,
  preselectApplication,
};