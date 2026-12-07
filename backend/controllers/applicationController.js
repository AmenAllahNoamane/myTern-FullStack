const Application = require("../models/Application");
const Internship = require("../models/Internship");
const User = require("../models/User");

const {
  COMPANY_PUBLIC_FIELDS,
  attachCompanyLogos,
} = require("../utils/companyPublic");
const {
  uploadPdf,
  createSignedUrl,
  isPdf,
  deleteFile,
} = require("../utils/storage");
const {
  notifyNewApplication,
  notifyStatusChange,
} = require("../services/notificationService");
const {
  computeMatch,
  matchLevel,
  compareByScore,
} = require("../services/matching");

// Informations du profil étudiant visibles par l'entreprise.
// Le CV de profil et la date de naissance restent privés.
const STUDENT_PUBLIC_FIELDS = [
  "fullName",
  "email",
  "studentProfile.skills",
  "studentProfile.avatarPath",
  "studentProfile.phone",
  "studentProfile.address",
  "studentProfile.city",
  "studentProfile.university",
  "studentProfile.studyLevel",
  "studentProfile.fieldOfStudy",
  "studentProfile.linkedinUrl",
  "studentProfile.bio",
].join(" ");

// POST /api/applications
const createApplication = async (req, res, next) => {
  const uploadedPaths = [];
  const cvFile = req.files?.cv?.[0];
  const letterFile = req.files?.coverLetter?.[0];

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

    // US13 : une seule candidature par offre. Vérifiée avant tout envoi de
    // fichier ; l'index unique reste la garantie en cas de double clic.
    if (await Application.exists({ student: req.user.id, internship: internship._id })) {
      return res.status(409).json({
        message: "Vous avez déjà postulé à cette offre.",
      });
    }

    // Anciennes offres sans réglage : lettre facultative.
    const letterRule = internship.coverLetter || "optional";

    if (letterRule === "required" && !letterFile) {
      return res.status(400).json({
        message: "Cette offre exige une lettre de motivation (PDF).",
      });
    }

    if (letterFile && letterRule !== "none" && !isPdf(letterFile.buffer)) {
      return res.status(400).json({
        message: "La lettre de motivation n'est pas un PDF valide.",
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
    if (cvFile) {
      if (!isPdf(cvFile.buffer)) {
        return res.status(400).json({
          message: "Le fichier fourni n'est pas un PDF valide.",
        });
      }

      const cvPath = await uploadPdf(
        cvFile.buffer,
        req.user.id,
        `application-cvs/${internship._id}`
      );
      uploadedPaths.push(cvPath);

      cvSnapshot = {
        storagePath: cvPath,
        originalName: cvFile.originalname,
        mimeType: "application/pdf",
        size: cvFile.size,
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

    let coverLetterSnapshot;

    // La lettre est ignorée si l'offre ne la demande pas.
    if (letterFile && letterRule !== "none") {
      const letterPath = await uploadPdf(
        letterFile.buffer,
        req.user.id,
        `application-letters/${internship._id}`
      );
      uploadedPaths.push(letterPath);

      coverLetterSnapshot = {
        storagePath: letterPath,
        originalName: letterFile.originalname,
        mimeType: "application/pdf",
        size: letterFile.size,
      };
    }

    const application = await Application.create({
      student: student._id,
      internship: internship._id,
      company: internship.company,
      cvSnapshot,
      coverLetterSnapshot,
      status: "pending",
      appliedAt: new Date(),
      statusUpdatedAt: new Date(),
    });

    await notifyNewApplication({
      application,
      internship,
      studentName: student.fullName,
    });

    return res.status(201).json({
      message: "Candidature envoyée avec succès.",
      application,
    });
  } catch (error) {
    for (const path of uploadedPaths) {
      try {
        await deleteFile(path);
      } catch (cleanupError) {
        console.error("Nettoyage du fichier impossible :", cleanupError.message);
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
        select:
          "title city type domain durationValue durationUnit status deadline requiredSkills coverLetter",
      })
      .populate({
        path: "company",
        select: COMPANY_PUBLIC_FIELDS,
      })
      .sort({ appliedAt: -1 });

    return res.status(200).json({
      applications: await attachCompanyLogos(applications),
    });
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
        // cvDomain / cvCity servent seulement au calcul du score (US30).
        select: `${STUDENT_PUBLIC_FIELDS} studentProfile.cvDomain studentProfile.cvCity`,
      })
      .populate({
        path: "internship",
        select: "title city type durationValue durationUnit domain requiredSkills",
      })
      .sort({ appliedAt: -1 })
      .lean();

    // Une seule URL signée par étudiant, même s'il a plusieurs candidatures.
    const avatarUrls = new Map();
    for (const application of applications) {
      if (!application.student) continue;

      // Avec lean(), le même objet étudiant est partagé entre ses
      // candidatures : on travaille sur une copie pour ne pas l'altérer.
      const { avatarPath, cvDomain, cvCity, ...publicProfile } =
        application.student.studentProfile || {};

      // US30 : score de compatibilité calculé à la volée.
      if (application.internship) {
        const match = computeMatch(
          { ...publicProfile, cvDomain, cvCity },
          application.internship
        );
        application.match = { ...match, level: matchLevel(match.score) };
      }

      if (avatarPath && !avatarUrls.has(avatarPath)) {
        try {
          avatarUrls.set(avatarPath, await createSignedUrl(avatarPath, 60 * 60));
        } catch (error) {
          console.error("Lien photo indisponible :", error.message);
          avatarUrls.set(avatarPath, "");
        }
      }

      application.student = {
        ...application.student,
        studentProfile: publicProfile,
        avatarUrl: avatarPath ? avatarUrls.get(avatarPath) : "",
      };
    }

    // Tri par score décroissant par défaut ; ?sort=date garde l'ordre chronologique.
    if (req.query.sort !== "date") applications.sort(compareByScore);

    return res.status(200).json({ applications });
  } catch (error) {
    next(error);
  }
};

// L'entreprise destinataire ou l'étudiant auteur de la candidature.
const canAccessFiles = (application, user) => {
  const ownerId =
    user.role === "student" ? application.student : application.company;
  return ownerId.toString() === user.id;
};

// GET /api/applications/:id/cv
// Accessible à l'entreprise propriétaire et à l'étudiant auteur.
const getApplicationCv = async (req, res, next) => {
  try {
    const application = await Application.findById(req.params.id);

    if (!application) {
      return res.status(404).json({
        message: "Candidature introuvable.",
      });
    }

    if (!canAccessFiles(application, req.user)) {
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

// GET /api/applications/:id/cover-letter
// Accessible à l'entreprise propriétaire et à l'étudiant auteur.
const getApplicationCoverLetter = async (req, res, next) => {
  try {
    const application = await Application.findById(req.params.id);

    if (!application) {
      return res.status(404).json({
        message: "Candidature introuvable.",
      });
    }

    if (!canAccessFiles(application, req.user)) {
      return res.status(403).json({
        message: "Vous n'avez pas accès à cette lettre.",
      });
    }

    if (!application.coverLetterSnapshot?.storagePath) {
      return res.status(404).json({
        message: "Aucune lettre de motivation pour cette candidature.",
      });
    }

    const signedUrl = await createSignedUrl(
      application.coverLetterSnapshot.storagePath
    );

    return res.status(200).json({
      url: signedUrl,
      expiresIn: 300,
    });
  } catch (error) {
    next(error);
  }
};

// Changements de statut autorisés pour l'entreprise.
// Une candidature annulée par l'étudiant n'est plus modifiable.
const STATUS_TRANSITIONS = {
  pending: ["preselected", "rejected"],
  preselected: ["accepted", "rejected", "pending"],
  accepted: ["preselected"],
  rejected: ["pending", "preselected"],
  cancelled: [],
};

const STATUS_MESSAGES = {
  pending: "Candidature remise en attente.",
  preselected: "Candidat présélectionné avec succès.",
  accepted: "Candidature acceptée.",
  rejected: "Candidature refusée.",
};

const changeStatus = async (req, res, next, nextStatus) => {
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

    if (!STATUS_MESSAGES[nextStatus]) {
      return res.status(400).json({ message: "Statut invalide." });
    }

    const allowed = STATUS_TRANSITIONS[application.status] || [];
    if (!allowed.includes(nextStatus)) {
      return res.status(400).json({
        message:
          application.status === "cancelled"
            ? "Cette candidature a été annulée par l'étudiant."
            : "Ce changement de statut n'est pas autorisé.",
        allowed,
      });
    }

    application.status = nextStatus;
    application.statusUpdatedAt = new Date();

    application.statusHistory.push({
      status: nextStatus,
      changedAt: new Date(),
      changedBy: req.user.id,
    });

    await application.save();

    const internship = await Internship.findById(application.internship)
      .select("title")
      .lean();

    await notifyStatusChange({
      application,
      internshipTitle: internship?.title,
      status: nextStatus,
    });

    return res.status(200).json({
      message: STATUS_MESSAGES[nextStatus],
      application,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/applications/:id/status   { status }
const updateApplicationStatus = (req, res, next) =>
  changeStatus(req, res, next, req.body?.status);

// PATCH /api/applications/:id/preselect (raccourci conservé)
const preselectApplication = (req, res, next) =>
  changeStatus(req, res, next, "preselected");

// PATCH /api/applications/:id/cancel
// L'étudiant auteur annule sa candidature tant qu'elle est en attente.
const cancelApplication = async (req, res, next) => {
  try {
    const application = await Application.findById(req.params.id);

    if (!application) {
      return res.status(404).json({ message: "Candidature introuvable." });
    }

    if (application.student.toString() !== req.user.id) {
      return res.status(403).json({
        message: "Vous ne pouvez pas annuler cette candidature.",
      });
    }

    if (application.status !== "pending") {
      return res.status(400).json({
        message:
          application.status === "cancelled"
            ? "Cette candidature est déjà annulée."
            : "Seule une candidature en attente peut être annulée.",
      });
    }

    const now = new Date();

    // Condition sur le statut : l'entreprise a pu agir entre-temps.
    const updated = await Application.findOneAndUpdate(
      { _id: application._id, student: req.user.id, status: "pending" },
      {
        $set: { status: "cancelled", statusUpdatedAt: now },
        $push: {
          statusHistory: {
            status: "cancelled",
            changedAt: now,
            changedBy: req.user.id,
          },
        },
      },
      { returnDocument: "after" }
    );

    if (!updated) {
      return res.status(409).json({
        message:
          "Le statut de cette candidature vient de changer : elle ne peut plus être annulée.",
      });
    }

    return res.status(200).json({
      message: "Candidature annulée.",
      application: updated,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  cancelApplication,
  createApplication,
  getMyApplications,
  getCompanyApplications,
  getApplicationCv,
  getApplicationCoverLetter,
  preselectApplication,
  updateApplicationStatus,
  STATUS_TRANSITIONS,
};