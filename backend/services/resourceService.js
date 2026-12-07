// US35 : ressources de formation pour une liste de compétences.
// Ordre de recherche : collection Resource, puis le fichier data/resources.json
// (utile tant que le script de seed n'a pas été lancé), puis un lien de
// recherche, pour qu'il y ait toujours au moins une ressource par compétence.
const path = require("path");
const fs = require("fs");
const Resource = require("../models/Resource");
const { resolveSkill } = require("../utils/skills");

const DATA_PATH = path.join(__dirname, "..", "data", "resources.json");
const MAX_SKILLS = 20;
const PER_SKILL = 3;
const LEVEL_ORDER = { débutant: 0, intermédiaire: 1, avancé: 2 };

let fileResources = null;
const loadFileResources = () => {
  if (!fileResources) {
    try {
      fileResources = JSON.parse(fs.readFileSync(DATA_PATH, "utf8")).resources || [];
    } catch (error) {
      console.error("Ressources locales illisibles :", error.message);
      fileResources = [];
    }
  }
  return fileResources;
};

const publicResource = (item, origin) => ({
  title: item.title,
  source: item.source,
  url: item.url,
  level: item.level || "débutant",
  language: item.language || "fr",
  free: item.free !== false,
  origin,
});

const searchFallback = (label) => ({
  title: `Tutoriels « ${label} » pour débuter`,
  source: "Recherche YouTube",
  url: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${label} tutoriel débutant`)}`,
  level: "débutant",
  language: "fr",
  free: true,
  origin: "search",
});

const byLevel = (a, b) => (LEVEL_ORDER[a.level] ?? 9) - (LEVEL_ORDER[b.level] ?? 9);

/**
 * Renvoie [{ skill: libellé, key, resources: [...] }] dans l'ordre demandé.
 */
const getResourcesForSkills = async (terms = []) => {
  const skills = [];
  const seen = new Set();
  for (const term of terms) {
    const skill = resolveSkill(term);
    if (!skill || seen.has(skill.key)) continue;
    seen.add(skill.key);
    skills.push(skill);
    if (skills.length >= MAX_SKILLS) break;
  }
  if (skills.length === 0) return [];

  const keys = skills.map((skill) => skill.key);
  let stored = [];
  try {
    stored = await Resource.find({ skill: { $in: keys } }).lean();
  } catch (error) {
    console.error("Ressources en base indisponibles :", error.message);
  }
  const local = loadFileResources();

  return skills.map((skill) => {
    let items = stored.filter((r) => r.skill === skill.key).map((r) => publicResource(r, "database"));
    if (items.length === 0) {
      items = local.filter((r) => r.skill === skill.key).map((r) => publicResource(r, "catalog"));
    }
    if (items.length === 0) items = [searchFallback(skill.label)];
    return {
      skill: skill.label,
      key: skill.key,
      resources: items.sort(byLevel).slice(0, PER_SKILL),
    };
  });
};

module.exports = { getResourcesForSkills, loadFileResources };
