require("./helpers");
const test = require("node:test");
const assert = require("node:assert/strict");

const {
  normalize,
  resolveSkill,
  uniqueSkills,
  resolveDomain,
  inferDomain,
} = require("../utils/skills");
const { mergeSkills, updateDismissed } = require("../services/skillAnalysis");

// Mêmes cas que cv-service/tests/test_skills.py : les deux côtés doivent
// donner la même forme canonique.
test("normalisation identique au cv-service", () => {
  assert.equal(normalize("  RÉSEAUX   Informatiques "), "reseaux informatiques");
  assert.equal(normalize("Scikit-Learn"), "scikit learn");
});

for (const term of ["Node.js", "nodejs", "node", "NODE.JS", "Node JS"]) {
  test(`variante « ${term} » → node.js`, () => {
    assert.equal(resolveSkill(term).key, "node.js");
    assert.equal(resolveSkill(term).known, true);
  });
}

for (const term of ["Réseaux", "reseaux", "RESEAUX", "réseau", "Networking"]) {
  test(`accents et synonymes : « ${term} » → reseaux`, () => {
    assert.equal(resolveSkill(term).key, "reseaux");
  });
}

test("les symboles sont conservés", () => {
  assert.equal(resolveSkill("C++").key, "c++");
  assert.equal(resolveSkill("C#").key, "c#");
  assert.equal(resolveSkill("CI/CD").key, "ci/cd");
});

test("compétence inconnue : libellé nettoyé, clé normalisée", () => {
  const skill = resolveSkill("  Blockchain. ");
  assert.equal(skill.known, false);
  assert.equal(skill.label, "Blockchain");
  assert.equal(skill.key, "blockchain");
  assert.equal(resolveSkill("   "), null);
});

test("uniqueSkills retire les doublons sur la forme normalisée", () => {
  assert.deepEqual(uniqueSkills(["nodejs", "Node.js", "react", "Blockchain", "blockchain"]), [
    resolveSkill("node.js").label,
    resolveSkill("react").label,
    "Blockchain",
  ]);
  assert.equal(uniqueSkills(["a", "b", "c"], 2).length, 2);
});

test("domaines : libellé et déduction depuis les compétences", () => {
  assert.equal(resolveDomain("web"), "Web");
  assert.equal(resolveDomain("inconnu"), null);
  assert.equal(inferDomain(["React", "HTML", "CSS", "Python"]), "Web");
});

test("fusion : les ajouts manuels restent, pas de doublon, compétences supprimées ignorées", () => {
  const merged = mergeSkills(["Gestion de projet", "nodejs"], ["node.js", "docker", "react"], ["docker"]);
  assert.deepEqual(merged, ["Gestion de projet", resolveSkill("node.js").label, resolveSkill("react").label]);
});

test("dismissedSkills : une compétence extraite retirée est mémorisée, rajoutée elle est oubliée", () => {
  const profile = { extractedSkills: ["Docker", "React"], dismissedSkills: [] };
  const dismissed = updateDismissed(profile, ["Docker", "React", "Perso"], ["React"]);
  // « Perso » n'était pas extraite : rien à mémoriser.
  assert.deepEqual(dismissed, ["docker"]);

  profile.dismissedSkills = dismissed;
  assert.deepEqual(updateDismissed(profile, ["React"], ["React", "docker"]), []);
});
