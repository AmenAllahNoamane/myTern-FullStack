const { run, query, doc, objectId } = require("./helpers");
const test = require("node:test");
const assert = require("node:assert/strict");

const User = require("../models/User");
const storage = require("../utils/storage");
const cvService = require("../services/cvService");
const { uploadMyCv, reanalyzeMyCv } = require("../controllers/cvController");
const { updateMyProfile } = require("../controllers/profileController");
const { resolveSkill } = require("../utils/skills");

const PDF = Buffer.from("%PDF-1.4 faux contenu");
const label = (term) => resolveSkill(term).label;

test.afterEach(() => {
  test.mock.restoreAll();
  cvService.setFetch(null);
});

const studentDoc = (profile = {}) =>
  doc({
    _id: objectId(),
    role: "student",
    fullName: "Étudiant Test",
    email: "e@test.local",
    studentProfile: { skills: [], dismissedSkills: [], ...profile },
  });

const mockUpload = () => {
  test.mock.method(storage, "uploadPdf", async () => "profile-cvs/u/cv.pdf");
  test.mock.method(storage, "deleteFile", async () => {});
};

const analyzeResponse = (overrides = {}) => ({
  source: "llm",
  skills: ["node.js", "react", "docker"],
  unknown_skills: ["Blockchain", "nodejs"],
  domain: "Web",
  education: "Licence informatique",
  city: "Tunis",
  model: "test",
  warning: "",
  text: "Texte du CV",
  ...overrides,
});

const okFetch = (payload) => async () => ({
  ok: true,
  status: 200,
  json: async () => payload,
});

const uploadReq = (user) => ({
  user: { id: user._id, role: "student" },
  file: { buffer: PDF, originalname: "cv.pdf", size: PDF.length },
});

test("US28 : cv-service injoignable → upload réussi, analysisStatus failed", async () => {
  const user = studentDoc({ skills: ["Gestion de projet"] });
  test.mock.method(User, "findById", () => query(user));
  mockUpload();
  cvService.setFetch(async () => {
    throw new TypeError("fetch failed");
  });

  const { res, error } = await run(uploadMyCv, uploadReq(user));

  assert.equal(error, null);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.analysis.analysisStatus, "failed");
  assert.equal(user.studentProfile.currentCv.storagePath, "profile-cvs/u/cv.pdf");
  assert.deepEqual(user.studentProfile.skills, ["Gestion de projet"]);
  assert.equal(user.saved, 1);
});

test("US28 : timeout du service → failed avec message clair", async () => {
  const user = studentDoc();
  test.mock.method(User, "findById", () => query(user));
  mockUpload();
  cvService.setFetch(async () => {
    const error = new Error("timeout");
    error.name = "TimeoutError";
    throw error;
  });

  const { res } = await run(uploadMyCv, uploadReq(user));
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.analysis.analysisStatus, "failed");
  assert.match(res.body.analysis.analysisMessage, /à temps/);
});

test("US28 : succès → champs remplis et compétences fusionnées sans écraser les ajouts manuels", async () => {
  const user = studentDoc({ skills: ["Gestion de projet", "React"] });
  test.mock.method(User, "findById", () => query(user));
  mockUpload();
  let calledUrl;
  cvService.setFetch(async (url, options) => {
    calledUrl = url;
    assert.ok(options.body instanceof FormData);
    return okFetch(analyzeResponse())();
  });

  const { res } = await run(uploadMyCv, uploadReq(user));
  const profile = user.studentProfile;

  assert.equal(res.statusCode, 200);
  assert.match(calledUrl, /\/analyze$/);
  assert.equal(profile.analysisStatus, "done");
  assert.equal(profile.analysisSource, "llm");
  assert.equal(profile.cvDomain, "Web");
  assert.equal(profile.cvCity, "Tunis");
  assert.equal(profile.cvEducation, "Licence informatique");
  assert.equal(profile.cvText, "Texte du CV");
  assert.ok(profile.analyzedAt instanceof Date);
  assert.deepEqual(profile.skills, ["Gestion de projet", "React", label("node.js"), label("docker")]);
  // « nodejs » est déjà connu (Node.js) : seule « Blockchain » reste à proposer.
  assert.deepEqual(profile.unknownSkills, ["Blockchain"]);
  // Le texte du CV n'est jamais renvoyé.
  assert.equal(JSON.stringify(res.body).includes("Texte du CV"), false);
});

test("US06 : une compétence supprimée n'est pas réintroduite par la réanalyse", async () => {
  const user = studentDoc({
    skills: ["React"],
    extractedSkills: ["React", "Docker"],
    dismissedSkills: ["docker"],
    currentCv: { storagePath: "profile-cvs/u/cv.pdf", originalName: "cv.pdf", size: 10 },
  });
  test.mock.method(User, "findById", () => query(user));
  test.mock.method(storage, "downloadFile", async () => PDF);
  cvService.setFetch(okFetch(analyzeResponse({ skills: ["react", "docker"], unknown_skills: [] })));

  const { res } = await run(reanalyzeMyCv, { user: { id: user._id, role: "student" } });

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.analysis.analysisStatus, "done");
  assert.deepEqual(user.studentProfile.skills, ["React"]);
});

test("US06 : réanalyse sans CV → 404", async () => {
  const user = studentDoc();
  test.mock.method(User, "findById", () => query(user));
  const { res } = await run(reanalyzeMyCv, { user: { id: user._id, role: "student" } });
  assert.equal(res.statusCode, 404);
});

test("US06 : réanalyse avec service en panne → 200 et failed, rien n'est perdu", async () => {
  const user = studentDoc({
    skills: ["React"],
    currentCv: { storagePath: "p", originalName: "cv.pdf", size: 10 },
  });
  test.mock.method(User, "findById", () => query(user));
  test.mock.method(storage, "downloadFile", async () => PDF);
  cvService.setFetch(async () => ({ ok: false, status: 500, json: async () => ({ detail: "boom" }) }));

  const { res } = await run(reanalyzeMyCv, { user: { id: user._id, role: "student" } });
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.analysis.analysisStatus, "failed");
  assert.deepEqual(user.studentProfile.skills, ["React"]);
});

test("US06 : PATCH skills normalise, mémorise les suppressions et retire les suggestions ajoutées", async () => {
  const user = studentDoc({
    skills: ["React", "Docker"],
    extractedSkills: ["React", "Docker"],
    unknownSkills: ["Blockchain", "Solidity"],
  });
  test.mock.method(User, "findById", () => query(user));
  test.mock.method(storage, "createSignedUrl", async () => "");

  const { res } = await run(updateMyProfile, {
    user: { id: user._id, role: "student" },
    body: { skills: ["react", "nodejs", "Node.js", "Blockchain"] },
  });

  assert.equal(res.statusCode, 200);
  assert.deepEqual(user.studentProfile.skills, [label("react"), label("node.js"), "Blockchain"]);
  assert.deepEqual(user.studentProfile.dismissedSkills, ["docker"]);
  assert.deepEqual(user.studentProfile.unknownSkills, ["Solidity"]);
  assert.equal(res.body.profile.studentProfile.analysisStatus, "none");
  assert.equal(res.body.profile.studentProfile.cvText, undefined);
});

test("le texte du CV n'apparaît pas dans le JSON d'un utilisateur", () => {
  const user = new User({
    fullName: "Test",
    email: "t@test.local",
    password: "12345678",
    role: "student",
    studentProfile: { cvText: "secret" },
  });
  assert.equal(JSON.stringify(user.toJSON()).includes("secret"), false);
});
