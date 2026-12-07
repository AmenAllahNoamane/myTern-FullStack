// Analyse du CV de profil (US28) et fusion des compétences (US06).
const { analyzeCv } = require("./cvService");
const { resolveSkill, resolveDomain, uniqueSkills } = require("../utils/skills");

const MAX_SKILLS = 50;
const MAX_UNKNOWN = 30;
const MAX_CV_TEXT = 20000;

/**
 * Ajoute les compétences extraites à la liste de l'étudiant :
 * - ses ajouts manuels sont conservés, dans leur ordre ;
 * - une compétence déjà présente (même forme normalisée) n'est pas dupliquée ;
 * - une compétence qu'il a supprimée (dismissed) n'est pas réintroduite.
 */
const mergeSkills = (current = [], extracted = [], dismissed = [], limit = MAX_SKILLS) => {
  const dismissedKeys = new Set(dismissed);
  const kept = uniqueSkills(current);
  const keys = new Set(kept.map((label) => resolveSkill(label).key));
  for (const label of uniqueSkills(extracted)) {
    const key = resolveSkill(label).key;
    if (keys.has(key) || dismissedKeys.has(key)) continue;
    keys.add(key);
    kept.push(label);
  }
  return kept.slice(0, limit);
};

/**
 * Met à jour `dismissedSkills` après une modification manuelle de la liste :
 * une compétence extraite que l'étudiant retire est mémorisée ; une compétence
 * qu'il ajoute de nouveau est « oubliée » de cette liste.
 */
const updateDismissed = (profile, previousSkills, nextSkills) => {
  const previousKeys = new Set(previousSkills.map((s) => resolveSkill(s)?.key).filter(Boolean));
  const nextKeys = new Set(nextSkills.map((s) => resolveSkill(s)?.key).filter(Boolean));
  const extractedKeys = new Set(
    (profile.extractedSkills || []).map((s) => resolveSkill(s)?.key).filter(Boolean)
  );
  const dismissed = new Set(profile.dismissedSkills || []);

  for (const key of previousKeys) {
    if (!nextKeys.has(key) && extractedKeys.has(key)) dismissed.add(key);
  }
  for (const key of nextKeys) dismissed.delete(key);

  return [...dismissed];
};

// Copie le résultat de POST /analyze dans le profil étudiant.
const applyAnalysis = (profile, result) => {
  const extracted = uniqueSkills(result.skills || []);
  const skillKeys = new Set(
    [...(profile.skills || []), ...extracted].map((s) => resolveSkill(s)?.key)
  );
  const unknown = uniqueSkills(result.unknown_skills || [])
    .filter((label) => !skillKeys.has(resolveSkill(label).key))
    .slice(0, MAX_UNKNOWN);

  profile.extractedSkills = extracted;
  profile.unknownSkills = unknown;
  profile.skills = mergeSkills(profile.skills, extracted, profile.dismissedSkills);
  profile.cvText = String(result.text || "").slice(0, MAX_CV_TEXT);
  profile.cvDomain = resolveDomain(result.domain) || String(result.domain || "").trim();
  profile.cvCity = String(result.city || "").trim().slice(0, 80);
  profile.cvEducation = String(result.education || "").trim().slice(0, 200);
  profile.analysisStatus = "done";
  profile.analysisSource = result.source === "llm" ? "llm" : "dictionary";
  profile.analysisMessage = String(result.warning || "").slice(0, 200);
  profile.analyzedAt = new Date();
};

const markFailed = (profile, message) => {
  profile.analysisStatus = "failed";
  profile.analysisSource = "";
  profile.analysisMessage = String(message || "Analyse indisponible.").slice(0, 200);
  profile.analyzedAt = new Date();
};

/**
 * Analyse un CV et met à jour le profil (sans l'enregistrer).
 * Ne lève jamais d'erreur : un échec donne analysisStatus = "failed".
 */
const analyzeIntoProfile = async (profile, buffer, fileName) => {
  profile.analysisStatus = "pending";
  try {
    const result = await analyzeCv(buffer, fileName);
    applyAnalysis(profile, result);
  } catch (error) {
    markFailed(profile, error.message);
  }
  return profile.analysisStatus;
};

// Champs d'analyse renvoyés au client (jamais le texte du CV).
const serializeAnalysis = (profile = {}) => ({
  extractedSkills: profile.extractedSkills || [],
  unknownSkills: profile.unknownSkills || [],
  cvDomain: profile.cvDomain || "",
  cvCity: profile.cvCity || "",
  cvEducation: profile.cvEducation || "",
  analysisStatus: profile.analysisStatus || "none",
  analysisSource: profile.analysisSource || "",
  analysisMessage: profile.analysisMessage || "",
  analyzedAt: profile.analyzedAt || null,
});

module.exports = {
  MAX_SKILLS,
  mergeSkills,
  updateDismissed,
  applyAnalysis,
  markFailed,
  analyzeIntoProfile,
  serializeAnalysis,
};
