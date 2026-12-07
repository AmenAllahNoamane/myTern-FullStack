const { run, query, doc, objectId } = require("./helpers");
const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

const app = require("../app");
const User = require("../models/User");
const storage = require("../utils/storage");
const { updateProfile, getProfile } = require("../controllers/profileController");
const { getMyCvUrl } = require("../controllers/profileController");
const { uploadMyCv } = require("../controllers/cvController");

test.afterEach(() => test.mock.restoreAll());

const studentDoc = (profile = {}) =>
  doc({
    _id: objectId(),
    role: "student",
    fullName: "Amina Ben Salah",
    email: "amina@test.local",
    studentProfile: { skills: [], ...profile },
  });

const companyDoc = (profile = {}) =>
  doc({
    _id: objectId(),
    role: "company",
    fullName: "Responsable",
    email: "rh@acme.test",
    companyProfile: { companyName: "Acme", ...profile },
  });

// --- US04 : profil étudiant ------------------------------------------------------

test("US04 : modifications enregistrées et réaffichées", async () => {
  const user = studentDoc();
  test.mock.method(User, "findById", () => query(user));

  const { res } = await run(updateProfile, {
    user: { id: user._id, role: "student" },
    body: {
      fullName: "Amina B. Salah",
      city: "Tunis",
      university: "INSAT",
      studyLevel: "Licence 3",
      linkedinUrl: "https://www.linkedin.com/in/amina",
      phone: "+216 20 123 456",
    },
  });

  assert.equal(res.statusCode, 200);
  assert.equal(user.saved, 1);
  assert.equal(res.body.profile.fullName, "Amina B. Salah");
  assert.equal(res.body.profile.studentProfile.city, "Tunis");
  assert.equal(res.body.profile.studentProfile.university, "INSAT");
});

for (const [label, body, pattern] of [
  ["nom trop court", { fullName: "A" }, /entre 2 et 100/],
  ["téléphone invalide", { phone: "abc" }, /téléphone/],
  ["lien LinkedIn invalide", { linkedinUrl: "linkedin.com/in/x" }, /http/],
  ["date de naissance future", { birthDate: "2999-01-01" }, /naissance/],
]) {
  test(`US04 : ${label} → 400, rien n'est enregistré`, async () => {
    const user = studentDoc();
    test.mock.method(User, "findById", () => query(user));
    const { res } = await run(updateProfile, { user: { id: user._id, role: "student" }, body });
    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, pattern);
    assert.equal(user.saved, 0);
  });
}

// --- US05 : CV de profil -----------------------------------------------------------

test("US05 : aucun fichier ou fichier non PDF → 400", async () => {
  const req = { user: { id: objectId(), role: "student" } };
  assert.equal((await run(uploadMyCv, req)).res.statusCode, 400);
  const notPdf = await run(uploadMyCv, {
    ...req,
    file: { buffer: Buffer.from("texte"), originalname: "cv.pdf", size: 5 },
  });
  assert.equal(notPdf.res.statusCode, 400);
  assert.match(notPdf.res.body.message, /PDF valide/);
});

test("US05 : remplacement du CV → nouveau fichier enregistré sur le profil", async () => {
  const user = studentDoc({
    currentCv: { storagePath: "profile-cvs/u/ancien.pdf", originalName: "ancien.pdf", size: 10 },
  });
  test.mock.method(User, "findById", () => query(user));
  test.mock.method(storage, "uploadPdf", async () => "profile-cvs/u/nouveau.pdf");
  const cvService = require("../services/cvService");
  cvService.setFetch(async () => {
    throw new TypeError("fetch failed");
  });

  const pdf = Buffer.from("%PDF-1.4 nouveau");
  const { res } = await run(uploadMyCv, {
    user: { id: user._id, role: "student" },
    file: { buffer: pdf, originalname: "nouveau.pdf", size: pdf.length },
  });
  cvService.setFetch(null);

  assert.equal(res.statusCode, 200);
  assert.equal(user.studentProfile.currentCv.storagePath, "profile-cvs/u/nouveau.pdf");
  assert.equal(res.body.cv.originalName, "nouveau.pdf");
  // Stockage privé : le chemin n'est jamais renvoyé.
  assert.equal(JSON.stringify(res.body).includes("profile-cvs/"), false);
});

test("US05 : lien du CV seulement s'il existe (bucket privé, lien signé)", async () => {
  const user = studentDoc();
  test.mock.method(User, "findById", () => query(user));
  const { res } = await run(getMyCvUrl, { user: { id: user._id, role: "student" } });
  assert.equal(res.statusCode, 404);
});

const withServer = async (fn) => {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  try {
    await fn(`http://127.0.0.1:${server.address().port}/api`);
  } finally {
    server.close();
  }
};

const studentToken = () => {
  const user = { _id: objectId(), role: "student", isActive: true };
  test.mock.method(User, "findById", () => query(user));
  return jwt.sign({ id: user._id, role: "student" }, process.env.JWT_SECRET);
};

test("US05 : un fichier non PDF envoyé à l'API → 400 avec message clair", async () => {
  test.mock.method(console, "error", () => {});
  await withServer(async (base) => {
    const form = new FormData();
    form.append("cv", new Blob(["bonjour"], { type: "text/plain" }), "cv.txt");
    const response = await fetch(`${base}/cv`, {
      method: "POST",
      headers: { Authorization: `Bearer ${studentToken()}` },
      body: form,
    });
    assert.equal(response.status, 400);
    assert.match((await response.json()).message, /PDF/);
  });
});

test("US05 : taille maximale contrôlée (5 Mo) → 400", async () => {
  test.mock.method(console, "error", () => {});
  await withServer(async (base) => {
    const form = new FormData();
    const big = Buffer.alloc(5 * 1024 * 1024 + 10, 0x20);
    big.write("%PDF-1.4");
    form.append("cv", new Blob([big], { type: "application/pdf" }), "cv.pdf");
    const response = await fetch(`${base}/cv`, {
      method: "POST",
      headers: { Authorization: `Bearer ${studentToken()}` },
      body: form,
    });
    assert.equal(response.status, 400);
    assert.match((await response.json()).message, /5 Mo/);
  });
});

// --- US19 : profil entreprise -------------------------------------------------------

test("US19 : nom, secteur, taille, ville, site et description modifiables", async () => {
  const user = companyDoc();
  test.mock.method(User, "findById", () => query(user));
  const body = {
    companyName: "Acme Tunisie",
    sector: "Logiciel",
    size: "11-50",
    city: "Sousse",
    website: "https://acme.tn",
    description: "Éditeur de logiciels.",
  };
  const { res } = await run(updateProfile, { user: { id: user._id, role: "company" }, body });

  assert.equal(res.statusCode, 200);
  assert.equal(user.saved, 1);
  for (const [key, value] of Object.entries(body)) {
    assert.equal(user.companyProfile[key], value, key);
  }
});

test("US19 : site web invalide → 400", async () => {
  const user = companyDoc();
  test.mock.method(User, "findById", () => query(user));
  const { res } = await run(updateProfile, {
    user: { id: user._id, role: "company" },
    body: { website: "acme.tn" },
  });
  assert.equal(res.statusCode, 400);
});

test("US04 / US19 : chaque rôle ne lit que son propre type de profil", async () => {
  const user = studentDoc();
  test.mock.method(User, "findById", () => query(user));
  const { res } = await run(getProfile, { user: { id: user._id, role: "company" } });
  assert.equal(res.statusCode, 403);
});
