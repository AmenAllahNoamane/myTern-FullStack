const { run, query, objectId } = require("./helpers");
const test = require("node:test");
const assert = require("node:assert/strict");

const Internship = require("../models/Internship");
const User = require("../models/User");
const { buildSkillInsights, distinctValues, lastMonths } = require("../services/skillInsights");
const { getSkillInsights } = require("../controllers/insightController");
const { resolveSkill } = require("../utils/skills");

test.afterEach(() => test.mock.restoreAll());

const label = (term) => resolveSkill(term).label;
const now = new Date(Date.UTC(2026, 11, 7));
const offers = [
  { requiredSkills: ["React", "Node.js", "nodejs"], publishedAt: new Date(Date.UTC(2026, 11, 1)), domain: "Web", city: "Tunis" },
  { requiredSkills: ["react", "Docker"], publishedAt: new Date(Date.UTC(2026, 10, 3)), domain: "Web", city: "Sfax" },
  { requiredSkills: ["Python", "React"], publishedAt: new Date(Date.UTC(2026, 9, 3)), domain: "Data", city: "tunis" },
];

test("US34 : classement, part des offres, compétences acquises", () => {
  const insights = buildSkillInsights({ activeOffers: offers, trendOffers: offers, studentSkills: ["react"], now });

  assert.equal(insights.totalOffers, 3);
  assert.equal(insights.topSkills[0].skill, label("react"));
  assert.equal(insights.topSkills[0].count, 3);
  assert.equal(insights.topSkills[0].share, 100);
  assert.equal(insights.topSkills[0].owned, true);
  // « Node.js » et « nodejs » dans la même offre ne comptent qu'une fois.
  assert.equal(insights.topSkills.find((s) => s.key === "node.js").count, 1);
  assert.ok(!insights.missingTop.includes(label("react")));
  assert.ok(insights.missingTop.includes(label("docker")));
});

test("US34 : carte par catégorie et tendances sur 6 mois", () => {
  const insights = buildSkillInsights({ activeOffers: offers, trendOffers: offers, now });

  assert.ok(insights.map.length > 0);
  assert.ok(insights.map.every((c) => c.children.length > 0));
  assert.deepEqual(insights.trends.months, ["2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12"]);
  const reactKey = insights.trends.series.find((s) => s.skill === label("react")).key;
  const december = insights.trends.data.find((row) => row.month === "2026-12");
  assert.equal(december.offers, 1);
  assert.equal(december[reactKey], 1);
});

test("US34 : aucune offre → résultats vides sans erreur", () => {
  const insights = buildSkillInsights({ now });
  assert.equal(insights.totalOffers, 0);
  assert.deepEqual(insights.topSkills, []);
  assert.equal(insights.trends.data.length, 6);
});

test("utilitaires : mois glissants et valeurs de filtre sans doublon", () => {
  assert.deepEqual(lastMonths(new Date(Date.UTC(2026, 1, 15)), 3), ["2025-12", "2026-01", "2026-02"]);
  assert.deepEqual(distinctValues(offers, "city"), ["Sfax", "Tunis"]);
});

test("US34 : route avec filtres domaine et ville appliqués aux offres actives", async () => {
  const filters = [];
  test.mock.method(Internship, "find", (filter) => {
    filters.push(filter);
    return query(offers);
  });
  test.mock.method(User, "findById", () => query({ studentProfile: { skills: ["Docker"] } }));

  const { res } = await run(getSkillInsights, {
    user: { id: objectId(), role: "student" },
    query: { domain: "web", city: "Tunis", top: "5" },
  });

  assert.equal(res.statusCode, 200);
  assert.equal(filters[0].status, "active");
  assert.ok(filters[0].domain.test("Web"));
  assert.ok(filters[0].city.test("TUNIS"));
  assert.ok(filters[1].publishedAt.$gte instanceof Date);
  assert.equal(res.body.filters.domain, "web");
  assert.ok(res.body.topSkills.length <= 5);
  assert.equal(res.body.topSkills.find((s) => s.key === "docker").owned, true);
});
