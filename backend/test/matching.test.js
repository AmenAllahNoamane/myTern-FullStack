const { run, query, objectId } = require("./helpers");
const test = require("node:test");
const assert = require("node:assert/strict");

const User = require("../models/User");
const Internship = require("../models/Internship");
const Application = require("../models/Application");
const {
  computeMatch,
  matchLevel,
  compareByScore,
} = require("../services/matching");
const { getInternships, getInternshipById } = require("../controllers/internshipController");
const { getCompanyApplications } = require("../controllers/applicationController");

test.afterEach(() => test.mock.restoreAll());

const offer = {
  title: "Stage React",
  domain: "Web",
  city: "Tunis",
  requiredSkills: ["React", "Node.js", "MongoDB", "Docker"],
};

test("score : 65 % compétences + 20 % domaine + 15 % ville", () => {
  const full = computeMatch(
    { skills: ["react", "nodejs", "MongoDB", "docker"], city: "tunis", cvDomain: "Web" },
    offer
  );
  assert.equal(full.score, 100);
  assert.deepEqual(full.missing, []);

  const half = computeMatch({ skills: ["React", "Node.js"], city: "Sfax" }, offer);
  // 2/4 compétences = 32,5 ; domaine déduit des compétences (Web) = 20 ; ville ≠ = 0.
  assert.equal(half.score, 53);
  assert.deepEqual(half.acquired, ["React", "Node.js"]);
  assert.deepEqual(half.missing, ["MongoDB", "Docker"]);
  assert.deepEqual(half.details, { skills: 33, domain: 20, city: 0, requiredCount: 4 });
});

test("US29 : profil vide → 0, offre sans compétence requise → part compétences à 50 %", () => {
  assert.equal(computeMatch({}, offer).score, 0);
  const noSkills = computeMatch({}, { ...offer, requiredSkills: [] });
  assert.equal(noSkills.details.skills, 33); // 65 × 0,5 arrondi
  assert.equal(noSkills.score, 33);
  const full = computeMatch({ city: "Tunis", cvDomain: "Web" }, { ...offer, requiredSkills: [] });
  assert.equal(full.score, 68); // 32,5 + 20 + 15
});

test("score : ville et domaine insensibles aux accents, CV et filière pris en compte", () => {
  const match = computeMatch(
    { skills: [], cvCity: "TUNIS", fieldOfStudy: "Développement web" },
    offer
  );
  assert.equal(match.details.city, 15);
  assert.equal(match.details.domain, 20);
  assert.equal(computeMatch({}, { ...offer, city: "Télétravail", requiredSkills: [] }).details.city, 15);
});

test("score : mis à jour quand le profil change (calcul à la volée)", () => {
  const profile = { skills: ["React"] };
  const before = computeMatch(profile, offer).score;
  profile.skills.push("Docker");
  assert.ok(computeMatch(profile, offer).score > before);
});

test("niveaux de couleur", () => {
  assert.equal(matchLevel(85), "high");
  assert.equal(matchLevel(50), "medium");
  assert.equal(matchLevel(10), "low");
});

test("US30 : tri par score décroissant, égalité départagée par date (plus ancienne d'abord)", () => {
  const list = [
    { id: "a", match: { score: 40 }, appliedAt: "2026-01-03" },
    { id: "b", match: { score: 80 }, appliedAt: "2026-01-05" },
    { id: "c", match: { score: 80 }, appliedAt: "2026-01-02" },
  ];
  assert.deepEqual(list.sort(compareByScore).map((x) => x.id), ["c", "b", "a"]);
});

test("US29 : la liste des offres renvoie le score de l'étudiant", async () => {
  test.mock.method(Internship, "find", () => query([{ _id: objectId(), ...offer }]));
  test.mock.method(Internship, "countDocuments", async () => 1);
  test.mock.method(User, "findById", () =>
    query({ studentProfile: { skills: ["React"], city: "Tunis" } })
  );

  const { res } = await run(getInternships, { user: { id: objectId(), role: "student" }, query: {} });

  assert.equal(res.statusCode, 200);
  const { match } = res.body.internships[0];
  assert.equal(typeof match.score, "number");
  assert.deepEqual(match.missing, ["Node.js", "MongoDB", "Docker"]);
});

test("US29 : un profil indisponible n'empêche pas d'afficher les offres", async () => {
  test.mock.method(Internship, "find", () => query([{ _id: objectId(), ...offer }]));
  test.mock.method(Internship, "countDocuments", async () => 1);
  test.mock.method(User, "findById", () => {
    throw new Error("base indisponible");
  });
  test.mock.method(console, "error", () => {});

  const { res } = await run(getInternships, { user: { id: objectId(), role: "student" }, query: {} });
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.internships[0].match, undefined);
});

test("US31 : le détail d'une offre distingue compétences acquises et manquantes", async () => {
  const future = new Date(Date.now() + 86400000);
  test.mock.method(Internship, "findById", () =>
    query({ _id: objectId(), ...offer, status: "active", deadline: future, company: { _id: objectId() } })
  );
  test.mock.method(User, "findById", () => query({ studentProfile: { skills: ["docker", "react"] } }));

  const { res } = await run(getInternshipById, {
    user: { id: objectId(), role: "student" },
    params: { id: objectId() },
  });

  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.internship.match.acquired, ["React", "Docker"]);
  assert.deepEqual(res.body.internship.match.missing, ["Node.js", "MongoDB"]);
});

test("US30 : candidatures de l'entreprise triées par score, sans champs internes", async () => {
  const internship = { _id: objectId(), ...offer };
  const student = (skills, city) => ({
    _id: objectId(),
    fullName: "X",
    studentProfile: { skills, city, cvDomain: "Web", cvCity: "" },
  });
  test.mock.method(Application, "find", () =>
    query([
      { _id: "faible", internship, student: student([], "Sfax"), appliedAt: "2026-01-04" },
      { _id: "fort-recent", internship, student: student(["React", "Docker"], "Tunis"), appliedAt: "2026-01-03" },
      { _id: "fort-ancien", internship, student: student(["React", "Docker"], "Tunis"), appliedAt: "2026-01-01" },
    ])
  );

  const { res } = await run(getCompanyApplications, { user: { id: objectId(), role: "company" }, query: {} });

  assert.deepEqual(res.body.applications.map((a) => a._id), ["fort-ancien", "fort-recent", "faible"]);
  assert.equal(res.body.applications[0].match.score, 68);
  assert.equal(res.body.applications[0].student.studentProfile.cvDomain, undefined);

  const byDate = await run(getCompanyApplications, {
    user: { id: objectId(), role: "company" },
    query: { sort: "date" },
  });
  assert.deepEqual(byDate.res.body.applications.map((a) => a._id), ["faible", "fort-recent", "fort-ancien"]);
});
