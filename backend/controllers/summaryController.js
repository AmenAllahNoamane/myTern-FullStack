// US32 : résumé IA d'un candidat (points forts, manques) pour une offre.
// L'IA est un plus : en cas d'indisponibilité, un message clair est renvoyé
// et le reste de la fiche candidat fonctionne normalement.
const Application = require("../models/Application");
const User = require("../models/User");
const Internship = require("../models/Internship");
const storage = require("../utils/storage");
const { toPlainText } = require("../utils/richText");
const { summarizeCandidate, analyzeCv } = require("../services/cvService");

const MIN_CV_TEXT = 50;
const MAX_OFFER_TEXT = 9500;

const UNAVAILABLE = {
  503: "Le résumé IA est indisponible pour le moment. Réessayez plus tard.",
  504: "Le service IA a mis trop de temps à répondre. Réessayez dans un instant.",
  502: "Le service IA a rencontré une erreur. Réessayez plus tard.",
};

// Texte de l'offre envoyé au service : titre, description, missions, prérequis.
const offerText = (internship) =>
  [
    internship.title,
    internship.domain && `Domaine : ${internship.domain}`,
    toPlainText(internship.description),
    internship.missions?.length && `Missions : ${internship.missions.join(" ; ")}`,
    internship.requirements?.length && `Prérequis : ${internship.requirements.join(" ; ")}`,
  ]
    .filter(Boolean)
    .join("\n")
    .slice(0, MAX_OFFER_TEXT);

const serialize = (summary) =>
  summary
    ? {
        pointsForts: summary.pointsForts || [],
        manques: summary.manques || [],
        acquises: summary.acquises || [],
        manquantes: summary.manquantes || [],
        resume: summary.resume || "",
        model: summary.model || "",
        generatedAt: summary.generatedAt || null,
      }
    : null;

// Candidature de l'entreprise connectée, avec le résumé en cache.
const findOwnApplication = async (req, res) => {
  const application = await Application.findById(req.params.id).select("+aiSummary");
  if (!application || application.company.toString() !== req.user.id) {
    res.status(404).json({ message: "Candidature introuvable." });
    return null;
  }
  return application;
};

/**
 * Texte du CV : si la candidature utilise le CV de profil, son texte déjà
 * extrait par l'analyse (US28). Sinon (autre PDF joint, ou CV de profil
 * jamais analysé), le CV de la candidature est envoyé au cv-service.
 */
const resolveCvText = async (application) => {
  if (application.cvSnapshot?.source === "profile") {
    const student = await User.findById(application.student)
      .select("studentProfile.cvText")
      .lean();
    const profileText = student?.studentProfile?.cvText || "";
    if (profileText.trim().length >= MIN_CV_TEXT) return profileText;
  }

  const path = application.cvSnapshot?.storagePath;
  if (!path) return "";
  const buffer = await storage.downloadFile(path);
  const analysis = await analyzeCv(buffer, application.cvSnapshot.originalName);
  return String(analysis.text || "");
};

// GET /api/applications/:id/summary : dernier résumé généré (ou null).
const getCandidateSummary = async (req, res, next) => {
  try {
    const application = await findOwnApplication(req, res);
    if (!application) return;
    return res.status(200).json({ summary: serialize(application.aiSummary) });
  } catch (error) {
    next(error);
  }
};

// POST /api/applications/:id/summary : génère (ou régénère) le résumé.
const generateCandidateSummary = async (req, res, next) => {
  try {
    const application = await findOwnApplication(req, res);
    if (!application) return;

    const internship = await Internship.findById(application.internship).lean();
    if (!internship) {
      return res.status(404).json({ message: "Offre introuvable." });
    }

    let result;
    try {
      const cvText = await resolveCvText(application);
      if (cvText.trim().length < MIN_CV_TEXT) {
        return res.status(422).json({
          message: "Le CV de ce candidat ne contient pas assez de texte lisible pour un résumé.",
        });
      }
      result = await summarizeCandidate({
        cvText,
        offerDescription: offerText(internship),
        offerSkills: internship.requiredSkills || [],
      });
    } catch (error) {
      console.error("Résumé IA indisponible :", error.message);
      if (error.statusCode === 422) {
        return res.status(422).json({
          message: "Le CV de ce candidat n'a pas pu être lu (PDF scanné ou protégé ?).",
        });
      }
      const status = [502, 503, 504].includes(error.statusCode) ? error.statusCode : 503;
      return res.status(status).json({ message: UNAVAILABLE[status] });
    }

    application.aiSummary = {
      pointsForts: result.points_forts || [],
      manques: result.manques || [],
      acquises: result.acquises || [],
      manquantes: result.manquantes || [],
      resume: result.resume || "",
      model: result.model || "",
      generatedAt: new Date(),
    };
    await application.save();

    return res.status(200).json({ summary: serialize(application.aiSummary) });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCandidateSummary,
  generateCandidateSummary,
  offerText,
};
