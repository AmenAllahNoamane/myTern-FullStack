// US34 : compétences les plus demandées dans les offres.
const { resolveSkill, normalize } = require("../utils/skills");

const CATEGORY_LABELS = {
  web: "Web",
  language: "Langages",
  data: "Data",
  ia: "IA",
  mobile: "Mobile",
  devops: "DevOps et cloud",
  network: "Réseaux",
  security: "Sécurité",
  design: "Design",
  quality: "Qualité et tests",
  method: "Méthodes",
  "": "Autres",
};

const monthKey = (date) => {
  const d = new Date(date);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};

// Les `count` derniers mois, du plus ancien au plus récent (« 2026-07 »…).
const lastMonths = (now, count) => {
  const months = [];
  const base = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  for (let i = count - 1; i >= 0; i -= 1) {
    months.push(monthKey(new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() - i, 1))));
  }
  return months;
};

// Compétences distinctes d'une offre (une offre compte une fois par compétence).
const offerSkills = (offer) => {
  const seen = new Map();
  for (const term of offer.requiredSkills || []) {
    const skill = resolveSkill(term);
    if (skill && !seen.has(skill.key)) seen.set(skill.key, skill);
  }
  return [...seen.values()];
};

/**
 * Construit les statistiques.
 * - activeOffers : offres actives (classement et carte des compétences)
 * - trendOffers  : offres publiées sur la période (tendances par mois)
 * - studentSkills : compétences de l'étudiant (repère « acquise »)
 */
const buildSkillInsights = ({
  activeOffers = [],
  trendOffers = [],
  studentSkills = [],
  top = 10,
  months = 6,
  now = new Date(),
}) => {
  const owned = new Set(studentSkills.map((s) => resolveSkill(s)?.key).filter(Boolean));

  const counts = new Map();
  for (const offer of activeOffers) {
    for (const skill of offerSkills(offer)) {
      const entry = counts.get(skill.key) || { ...skill, count: 0 };
      entry.count += 1;
      counts.set(skill.key, entry);
    }
  }

  const ranked = [...counts.values()].sort(
    (a, b) => b.count - a.count || a.label.localeCompare(b.label, "fr")
  );
  const total = activeOffers.length;
  const topSkills = ranked.slice(0, top).map((skill, index) => ({
    rank: index + 1,
    key: skill.key,
    skill: skill.label,
    category: CATEGORY_LABELS[skill.category] || CATEGORY_LABELS[""],
    count: skill.count,
    share: total ? Math.round((skill.count / total) * 100) : 0,
    owned: owned.has(skill.key),
  }));

  // Carte des compétences : catégories et leurs compétences (toutes, pas seulement le top).
  const categories = new Map();
  for (const skill of ranked) {
    const name = CATEGORY_LABELS[skill.category] || CATEGORY_LABELS[""];
    const category = categories.get(name) || { name, count: 0, children: [] };
    category.count += skill.count;
    category.children.push({ name: skill.label, size: skill.count, owned: owned.has(skill.key) });
    categories.set(name, category);
  }
  const map = [...categories.values()]
    .sort((a, b) => b.count - a.count)
    .map((category) => ({ ...category, children: category.children.slice(0, 12) }));

  // Tendances : nombre d'offres publiées par mois demandant chacune des 5 premières compétences.
  const monthList = lastMonths(now, months);
  // Clés « s0 »… : un libellé comme « Node.js » ne peut pas servir de clé de graphique.
  const trendKeys = topSkills.slice(0, 5).map((skill, index) => ({ ...skill, id: `s${index}` }));
  const byMonth = new Map(
    monthList.map((month) => [
      month,
      { month, offers: 0, ...Object.fromEntries(trendKeys.map((s) => [s.id, 0])) },
    ])
  );
  for (const offer of trendOffers) {
    const row = byMonth.get(monthKey(offer.publishedAt || offer.createdAt));
    if (!row) continue;
    row.offers += 1;
    const keys = new Set(offerSkills(offer).map((s) => s.key));
    for (const skill of trendKeys) if (keys.has(skill.key)) row[skill.id] += 1;
  }

  return {
    totalOffers: total,
    topSkills,
    map,
    trends: {
      months: monthList,
      series: trendKeys.map((s) => ({ key: s.id, skill: s.skill })),
      data: [...byMonth.values()],
    },
    missingTop: topSkills.filter((skill) => !skill.owned).map((skill) => skill.skill),
  };
};

// Valeurs proposées dans les filtres, sans doublon (comparaison normalisée).
const distinctValues = (offers, field) => {
  const seen = new Map();
  for (const offer of offers) {
    const value = String(offer[field] || "").trim();
    const key = normalize(value);
    if (key && !seen.has(key)) seen.set(key, value);
  }
  return [...seen.values()].sort((a, b) => a.localeCompare(b, "fr"));
};

module.exports = { buildSkillInsights, distinctValues, lastMonths, CATEGORY_LABELS };
