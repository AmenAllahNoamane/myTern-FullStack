// Score de compatibilité étudiant / offre (US29, US30, US31).
// Calculé à la volée : il suit toujours le profil et l'offre actuels.
//   65 % compétences : part des compétences requises que l'étudiant possède
//   20 % domaine     : domaine de l'offre = domaine de l'étudiant
//   15 % ville       : ville de l'offre = ville de l'étudiant
const User = require("../models/User");
const {
  normalize,
  resolveSkill,
  resolveDomain,
  inferDomain,
} = require("../utils/skills");

const WEIGHTS = { skills: 65, domain: 20, city: 15 };
const NO_SKILLS_RATIO = 0.5;

// Champs du profil étudiant utiles au calcul.
const MATCH_PROFILE_FIELDS = [
  "studentProfile.skills",
  "studentProfile.city",
  "studentProfile.cvCity",
  "studentProfile.cvDomain",
  "studentProfile.fieldOfStudy",
].join(" ");

const REMOTE = /(a distance|teletravail|remote)/;

const domainOf = (value) => resolveDomain(value) || normalize(value) || null;

// Domaines possibles de l'étudiant : celui du CV, celui de sa filière,
// et celui qui ressort de ses compétences.
const studentDomains = (profile = {}) =>
  new Set(
    [
      profile.cvDomain && domainOf(profile.cvDomain),
      profile.fieldOfStudy && resolveDomain(profile.fieldOfStudy),
      inferDomain(profile.skills || []),
    ].filter(Boolean)
  );

const studentCities = (profile = {}) =>
  new Set([profile.city, profile.cvCity].map(normalize).filter(Boolean));

/**
 * Compare un profil étudiant et une offre.
 * Renvoie { score (0-100), acquired, missing, details }.
 * `acquired` / `missing` reprennent les libellés de l'offre.
 */
const computeMatch = (profile = {}, internship = {}) => {
  const studentKeys = new Set(
    (profile.skills || []).map((skill) => resolveSkill(skill)?.key).filter(Boolean)
  );

  const acquired = [];
  const missing = [];
  const seen = new Set();
  for (const skill of internship.requiredSkills || []) {
    const resolved = resolveSkill(skill);
    if (!resolved || seen.has(resolved.key)) continue;
    seen.add(resolved.key);
    (studentKeys.has(resolved.key) ? acquired : missing).push(String(skill).trim());
  }

  const required = acquired.length + missing.length;
  // Offre sans compétence requise : on ne peut rien comparer, la part
  // compétences est neutre (50 %) plutôt que pleine.
  const skillsRatio = required === 0 ? NO_SKILLS_RATIO : acquired.length / required;

  const offerDomain = internship.domain ? domainOf(internship.domain) : null;
  const domainMatch = Boolean(offerDomain && studentDomains(profile).has(offerDomain));

  const offerCity = normalize(internship.city);
  const cityMatch = Boolean(
    offerCity && (REMOTE.test(offerCity) || studentCities(profile).has(offerCity))
  );

  const score = Math.round(
    WEIGHTS.skills * skillsRatio +
      WEIGHTS.domain * (domainMatch ? 1 : 0) +
      WEIGHTS.city * (cityMatch ? 1 : 0)
  );

  return {
    score: Math.max(0, Math.min(100, score)),
    acquired,
    missing,
    details: {
      skills: Math.round(WEIGHTS.skills * skillsRatio),
      domain: domainMatch ? WEIGHTS.domain : 0,
      city: cityMatch ? WEIGHTS.city : 0,
      requiredCount: required,
    },
  };
};

// Niveau affiché (code couleur côté interface).
const matchLevel = (score) => (score >= 70 ? "high" : score >= 40 ? "medium" : "low");

// Profil de l'étudiant connecté pour le calcul ; null si indisponible.
// Le score est un plus : une erreur ne doit pas bloquer la liste des offres.
const loadMatchProfile = async (userId) => {
  try {
    const user = await User.findById(userId).select(MATCH_PROFILE_FIELDS).lean();
    return user?.studentProfile || {};
  } catch (error) {
    console.error("Profil pour le score indisponible :", error.message);
    return null;
  }
};

// Ajoute `match` à chaque offre (objets simples).
const attachMatches = (internships, profile) =>
  profile
    ? internships.map((internship) => {
        const result = computeMatch(profile, internship);
        return { ...internship, match: { ...result, level: matchLevel(result.score) } };
      })
    : internships;

/**
 * Tri des candidatures (US30) : score décroissant ; à score égal,
 * la candidature la plus ancienne passe d'abord (premier arrivé).
 */
const compareByScore = (a, b) =>
  (b.match?.score ?? -1) - (a.match?.score ?? -1) ||
  new Date(a.appliedAt) - new Date(b.appliedAt);

module.exports = {
  WEIGHTS,
  NO_SKILLS_RATIO,
  MATCH_PROFILE_FIELDS,
  computeMatch,
  matchLevel,
  loadMatchProfile,
  attachMatches,
  compareByScore,
};
