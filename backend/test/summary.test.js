const { run, query, doc, objectId } = require("./helpers");
const test = require("node:test");
const assert = require("node:assert/strict");

const Application = require("../models/Application");
const User = require("../models/User");
const Internship = require("../models/Internship");
const storage = require("../utils/storage");
const cvService = require("../services/cvService");
const {
  getCandidateSummary,
  generateCandidateSummary,
  offerText,
} = require("../controllers/summaryController");

test.afterEach(() => {
  test.mock.restoreAll();
  cvService.setFetch(null);
});

const company = { id: objectId(), role: "company" };
const CV_TEXT = "Étudiant en informatique, projets React et Node.js, stage chez Acme. ".repeat(2);

const application = (overrides = {}) =>
  doc({
    _id: objectId(),
    company: { toString: () => company.id },
    student: objectId(),
    internship: objectId(),
    cvSnapshot: { storagePath: "applications/x.pdf", originalName: "cv.pdf", source: "profile" },
    ...overrides,
  });

const mockFind = (app) =>
  test.mock.method(Application, "findById", () => ({ select: async () => app }));

const internship = {
  title: "Stage React",
  domain: "Web",
  description: "<p>Développer une <strong>application</strong> web.</p>",
  missions: ["Interface"],
  requirements: [],
  requiredSkills: ["React", "Docker"],
};

const summaryPayload = {
  points_forts: ["Projets React"],
  manques: ["Docker"],
  acquises: ["React"],
  manquantes: ["Docker"],
  resume: "Bon profil front-end.",
  model: "test",
};

test("US32 : texte de l'offre sans HTML", () => {
  const text = offerText(internship);
  assert.match(text, /Stage React/);
  assert.match(text, /Développer une application web\./);
  assert.equal(text.includes("<"), false);
});

test("US32 : candidature d'une autre entreprise → 404", async () => {
  mockFind(application({ company: { toString: () => objectId() } }));
  const { res } = await run(generateCandidateSummary, { user: company, params: { id: objectId() } });
  assert.equal(res.statusCode, 404);
});

test("US32 : résumé généré avec le texte du CV de profil et mis en cache", async () => {
  const app = application();
  mockFind(app);
  test.mock.method(Internship, "findById", () => query(internship));
  test.mock.method(User, "findById", () => query({ studentProfile: { cvText: CV_TEXT } }));
  let sent;
  cvService.setFetch(async (url, options) => {
    sent = { url, body: JSON.parse(options.body) };
    return { ok: true, status: 200, json: async () => summaryPayload };
  });

  const { res } = await run(generateCandidateSummary, { user: company, params: { id: app._id } });

  assert.equal(res.statusCode, 200);
  assert.match(sent.url, /\/summarize$/);
  assert.equal(sent.body.cv_text, CV_TEXT);
  assert.deepEqual(sent.body.offer_skills, ["React", "Docker"]);
  assert.deepEqual(res.body.summary.pointsForts, ["Projets React"]);
  assert.deepEqual(res.body.summary.manquantes, ["Docker"]);
  assert.equal(app.saved, 1);

  const cached = await run(getCandidateSummary, { user: company, params: { id: app._id } });
  assert.equal(cached.res.body.summary.resume, "Bon profil front-end.");
});

test("US32 : autre CV joint → texte extrait via /analyze", async () => {
  const app = application({
    cvSnapshot: { storagePath: "applications/y.pdf", originalName: "autre.pdf", source: "other" },
  });
  mockFind(app);
  test.mock.method(Internship, "findById", () => query(internship));
  test.mock.method(storage, "downloadFile", async () => Buffer.from("%PDF-1.4"));
  const calls = [];
  cvService.setFetch(async (url) => {
    calls.push(url);
    const payload = url.endsWith("/analyze") ? { text: CV_TEXT } : summaryPayload;
    return { ok: true, status: 200, json: async () => payload };
  });

  const { res } = await run(generateCandidateSummary, { user: company, params: { id: app._id } });

  assert.equal(res.statusCode, 200);
  assert.deepEqual(calls.map((u) => u.split("/").pop()), ["analyze", "summarize"]);
});

test("US32 : IA indisponible → 503 avec message clair, rien n'est enregistré", async () => {
  const app = application();
  mockFind(app);
  test.mock.method(Internship, "findById", () => query(internship));
  test.mock.method(User, "findById", () => query({ studentProfile: { cvText: CV_TEXT } }));
  test.mock.method(console, "error", () => {});
  cvService.setFetch(async () => ({
    ok: false,
    status: 503,
    json: async () => ({ detail: "GROQ_API_KEY absente" }),
  }));

  const { res } = await run(generateCandidateSummary, { user: company, params: { id: app._id } });

  assert.equal(res.statusCode, 503);
  assert.match(res.body.message, /indisponible/);
  assert.equal(res.body.message.includes("GROQ"), false);
  assert.equal(app.saved, 0);
});

test("US32 : CV sans texte lisible → 422", async () => {
  const app = application();
  mockFind(app);
  test.mock.method(Internship, "findById", () => query(internship));
  test.mock.method(User, "findById", () => query({ studentProfile: { cvText: "" } }));
  test.mock.method(storage, "downloadFile", async () => Buffer.from("%PDF-1.4"));
  cvService.setFetch(async () => ({ ok: true, status: 200, json: async () => ({ text: "" }) }));

  const { res } = await run(generateCandidateSummary, { user: company, params: { id: app._id } });
  assert.equal(res.statusCode, 422);
});
