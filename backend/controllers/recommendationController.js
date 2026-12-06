const mongoose = require("mongoose");
const Recommendation = require("../models/Recommendation");
const Application = require("../models/Application");
const {
  RECOMMENDATION_MIN_LENGTH,
  RECOMMENDATION_MAX_LENGTH,
} = require("../models/Recommendation");
const {
  COMPANY_PUBLIC_FIELDS,
  attachCompanyLogos,
} = require("../utils/companyPublic");
const { createSignedUrl } = require("../utils/storage");

// Texte brut : caractères de contrôle supprimés, retours à la ligne conservés.
const normalizeContent = (value) =>
  String(value ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

const validateContent = (value) => {
  const content = normalizeContent(value);

  if (
    content.length < RECOMMENDATION_MIN_LENGTH ||
    content.length > RECOMMENDATION_MAX_LENGTH
  ) {
    return {
      error: `La recommandation doit contenir entre ${RECOMMENDATION_MIN_LENGTH} et ${RECOMMENDATION_MAX_LENGTH} caractères.`,
    };
  }

  return { content };
};

const populateRecommendations = (query) =>
  query
    .populate("company", COMPANY_PUBLIC_FIELDS)
    .populate("internship", "title type")
    .sort({ createdAt: -1 });

const serialize = async (recommendations, userId) =>
  (await attachCompanyLogos(recommendations)).map((item) => ({
    ...item,
    isMine: Boolean(userId) && item.company?._id?.toString() === userId,
  }));

// Charge une recommandation rédigée par l'entreprise connectée.
const findOwnRecommendation = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(404).json({ message: "Recommandation introuvable." });
    return null;
  }

  const recommendation = await Recommendation.findById(req.params.id);

  if (!recommendation) {
    res.status(404).json({ message: "Recommandation introuvable." });
    return null;
  }

  if (recommendation.company.toString() !== req.user.id) {
    res.status(403).json({
      message: "Vous ne pouvez pas modifier cette recommandation.",
    });
    return null;
  }

  return recommendation;
};

// POST /api/recommendations   { applicationId, content }
// Réservé aux candidatures acceptées : on recommande un stagiaire, pas un candidat.
const createRecommendation = async (req, res, next) => {
  try {
    const { applicationId } = req.body || {};

    if (!mongoose.isValidObjectId(applicationId)) {
      return res.status(400).json({ message: "Candidature invalide." });
    }

    const { content, error } = validateContent(req.body?.content);
    if (error) return res.status(400).json({ message: error });

    const application = await Application.findById(applicationId);

    if (!application) {
      return res.status(404).json({ message: "Candidature introuvable." });
    }

    if (application.company.toString() !== req.user.id) {
      return res.status(403).json({
        message: "Vous ne pouvez recommander que vos propres candidats.",
      });
    }

    if (application.status !== "accepted") {
      return res.status(400).json({
        message:
          "Vous ne pouvez recommander qu'un étudiant dont vous avez accepté la candidature.",
      });
    }

    const recommendation = await Recommendation.create({
      company: req.user.id,
      student: application.student,
      application: application._id,
      internship: application.internship,
      content,
    });

    return res.status(201).json({
      message: "Recommandation publiée sur le profil de l'étudiant.",
      recommendation,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Vous avez déjà rédigé une recommandation pour cette candidature.",
      });
    }
    next(error);
  }
};

// PATCH /api/recommendations/:id   { content }
const updateRecommendation = async (req, res, next) => {
  try {
    const recommendation = await findOwnRecommendation(req, res);
    if (!recommendation) return;

    const { content, error } = validateContent(req.body?.content);
    if (error) return res.status(400).json({ message: error });

    recommendation.content = content;
    await recommendation.save();

    return res.status(200).json({
      message: "Recommandation mise à jour.",
      recommendation,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/recommendations/:id
const deleteRecommendation = async (req, res, next) => {
  try {
    const recommendation = await findOwnRecommendation(req, res);
    if (!recommendation) return;

    await recommendation.deleteOne();

    return res.status(200).json({ message: "Recommandation supprimée." });
  } catch (error) {
    next(error);
  }
};

// GET /api/recommendations/mine
// Recommandations reçues par l'étudiant connecté.
const getMyRecommendations = async (req, res, next) => {
  try {
    const recommendations = await populateRecommendations(
      Recommendation.find({ student: req.user.id }).select("-student -application")
    );

    return res.status(200).json({
      recommendations: await serialize(recommendations),
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/recommendations/student/:studentId
// Réservé aux entreprises ayant reçu une candidature de cet étudiant.
const getStudentRecommendations = async (req, res, next) => {
  try {
    const { studentId } = req.params;

    if (!mongoose.isValidObjectId(studentId)) {
      return res.status(404).json({ message: "Candidat introuvable." });
    }

    const hasApplied = await Application.exists({
      student: studentId,
      company: req.user.id,
    });

    if (!hasApplied) {
      return res.status(403).json({
        message: "Ce candidat n'a pas postulé à vos offres.",
      });
    }

    const recommendations = await populateRecommendations(
      Recommendation.find({ student: studentId }).select("-student")
    );

    const serialized = (await serialize(recommendations, req.user.id)).map(
      (item) => (item.isMine ? item : { ...item, application: undefined })
    );

    return res.status(200).json({ recommendations: serialized });
  } catch (error) {
    next(error);
  }
};

// GET /api/recommendations/interns
// Stagiaires de l'entreprise (candidatures acceptées) et sa recommandation éventuelle.
const getMyInterns = async (req, res, next) => {
  try {
    const applications = await Application.find({
      company: req.user.id,
      status: "accepted",
    })
      .populate("student", "fullName studentProfile.avatarPath studentProfile.university studentProfile.fieldOfStudy")
      .populate("internship", "title type city")
      .sort({ statusUpdatedAt: -1 })
      .lean();

    const recommendations = await Recommendation.find({
      company: req.user.id,
      application: { $in: applications.map((item) => item._id) },
    })
      .select("application content createdAt updatedAt")
      .lean();

    const byApplication = new Map(
      recommendations.map((item) => [item.application.toString(), item])
    );

    const avatarUrls = new Map();
    const interns = [];

    for (const application of applications) {
      if (!application.student) continue;

      const { avatarPath, ...profile } = application.student.studentProfile || {};
      if (avatarPath && !avatarUrls.has(avatarPath)) {
        avatarUrls.set(
          avatarPath,
          await createSignedUrl(avatarPath, 60 * 60).catch((error) => {
            console.error("Lien photo indisponible :", error.message);
            return "";
          })
        );
      }

      interns.push({
        applicationId: application._id,
        acceptedAt: application.statusUpdatedAt,
        internship: application.internship,
        student: {
          _id: application.student._id,
          fullName: application.student.fullName,
          studentProfile: profile,
          avatarUrl: avatarPath ? avatarUrls.get(avatarPath) : "",
        },
        recommendation: byApplication.get(application._id.toString()) || null,
      });
    }

    return res.status(200).json({ interns });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMyInterns,
  createRecommendation,
  updateRecommendation,
  deleteRecommendation,
  getMyRecommendations,
  getStudentRecommendations,
  normalizeContent,
};
