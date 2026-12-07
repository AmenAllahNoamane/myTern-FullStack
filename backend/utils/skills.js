const fs = require("fs");
const path = require("path");

// Dictionnaire partagé avec le cv-service (shared/skills.json).
// Les règles de normalisation sont identiques à cv-service/app/skills.py :
// minuscules, accents retirés, « - », « _ » et apostrophes remplacés par
// des espaces, espaces multiples réduits ; « . + # / » sont conservés.
const DICTIONARY_PATH =
  process.env.SKILLS_PATH ||
  path.resolve(__dirname, "..", "..", "shared", "skills.json");

const EDGE_CHARS = " .,;:!?()[]{}\"*•·|";

const normalize = (value) =>
  String(value ?? "")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/’/g, "'")
    .replace(/–/g, "-")
    .replace(/[_\-']/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const stripEdges = (value) => {
  let start = 0;
  let end = value.length;
  while (start < end && EDGE_CHARS.includes(value[start])) start += 1;
  while (end > start && EDGE_CHARS.includes(value[end - 1])) end -= 1;
  return value.slice(start, end);
};

const loadDictionary = (filePath = DICTIONARY_PATH) => {
  const data = JSON.parse(fs.readFileSync(filePath, "utf8"));

  const skills = new Map(); // nom canonique -> { name, label, category }
  const index = new Map(); // alias normalisé -> nom canonique
  for (const skill of data.skills) {
    skills.set(skill.name, {
      name: skill.name,
      label: skill.label || skill.name,
      category: skill.category || "",
    });
    for (const alias of [skill.name, skill.label, ...(skill.aliases || [])]) {
      const key = normalize(alias);
      if (key && !index.has(key)) index.set(key, skill.name);
    }
  }

  const domains = new Map(); // alias normalisé -> libellé
  const domainByCategory = new Map();
  for (const domain of data.domains || []) {
    for (const alias of [domain.name, domain.label, ...(domain.aliases || [])]) {
      const key = normalize(alias);
      if (key && !domains.has(key)) domains.set(key, domain.label);
    }
    for (const category of domain.categories || []) {
      domainByCategory.set(category, domain.label);
    }
  }

  return {
    skills,
    index,
    domains,
    domainByCategory,
    domainLabels: (data.domains || []).map((domain) => domain.label),
  };
};

let dictionary = null;
const getDictionary = () => {
  if (!dictionary) dictionary = loadDictionary();
  return dictionary;
};

/**
 * Résout un terme libre.
 * - Connu : { key: nom canonique, label: libellé du dictionnaire, known: true }
 * - Inconnu : { key: forme normalisée, label: terme nettoyé, known: false }
 * Renvoie null pour une valeur vide.
 */
const resolveSkill = (term) => {
  const raw = String(term ?? "").replace(/\s+/g, " ").trim();
  const normalized = normalize(raw);
  if (!normalized) return null;

  const { index, skills } = getDictionary();
  const name = index.get(normalized) || index.get(stripEdges(normalized));
  if (name) {
    const skill = skills.get(name);
    return { key: name, label: skill.label, category: skill.category, known: true };
  }
  const cleaned = stripEdges(raw) || raw;
  return { key: stripEdges(normalized) || normalized, label: cleaned, category: "", known: false };
};

const skillKey = (term) => resolveSkill(term)?.key || "";

// Libellés sans doublon (comparaison sur la forme normalisée), ordre conservé.
const uniqueSkills = (list, limit = Infinity) => {
  const seen = new Set();
  const result = [];
  for (const term of list || []) {
    const skill = resolveSkill(term);
    if (!skill || seen.has(skill.key)) continue;
    seen.add(skill.key);
    result.push(skill.label);
    if (result.length >= limit) break;
  }
  return result;
};

// Libellé de domaine (« Web », « Data »…) ou null.
const resolveDomain = (value) => {
  const normalized = normalize(value);
  if (!normalized) return null;
  const { domains } = getDictionary();
  return domains.get(normalized) || domains.get(stripEdges(normalized)) || null;
};

// Domaine le plus représenté parmi les catégories des compétences.
const inferDomain = (terms) => {
  const { domainByCategory } = getDictionary();
  const counts = new Map();
  for (const term of terms || []) {
    const skill = resolveSkill(term);
    const domain = skill?.known && domainByCategory.get(skill.category);
    if (domain) counts.set(domain, (counts.get(domain) || 0) + 1);
  }
  let best = null;
  for (const [domain, count] of counts) {
    if (!best || count > best.count) best = { domain, count };
  }
  return best ? best.domain : null;
};

module.exports = {
  normalize,
  resolveSkill,
  skillKey,
  uniqueSkills,
  resolveDomain,
  inferDomain,
  getDictionary,
  loadDictionary,
};
