const { query, objectId } = require("./helpers");
const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

const app = require("../app");
const User = require("../models/User");
const Internship = require("../models/Internship");
const Notification = require("../models/Notification");

let server;
let baseUrl;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}/api`;
});

test.after(() => server.close());
test.afterEach(() => test.mock.restoreAll());

const tokenFor = (role) => {
  const user = { _id: objectId(), role, isActive: true };
  test.mock.method(User, "findById", () => query(user));
  return jwt.sign({ id: user._id, role }, process.env.JWT_SECRET);
};

const call = async (path, { method = "GET", token, body } = {}) => {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: response.status, body: await response.json() };
};

test("la page publique d'une entreprise est accessible sans connexion", async () => {
  test.mock.method(User, "findOne", () =>
    query({ _id: objectId(), companyProfile: { companyName: "Acme", logoPath: "" } })
  );
  test.mock.method(Internship, "find", () => query([]));

  const { status, body } = await call(`/companies/${objectId()}`);

  assert.equal(status, 200);
  assert.equal(body.company.companyProfile.companyName, "Acme");
});

test("les favoris exigent une connexion étudiant", async () => {
  assert.equal((await call("/favorites")).status, 401);

  const token = tokenFor("company");
  assert.equal((await call("/favorites", { token })).status, 403);
});

test("les notifications sont accessibles aux deux rôles", async () => {
  test.mock.method(Notification, "updateMany", async () => ({ modifiedCount: 0 }));

  for (const role of ["student", "company"]) {
    const token = tokenFor(role);
    const { status } = await call("/notifications/read-all", { method: "PATCH", token });
    assert.equal(status, 200, role);
    test.mock.restoreAll();
    test.mock.method(Notification, "updateMany", async () => ({ modifiedCount: 0 }));
  }
});

test("seule une entreprise peut rédiger une recommandation", async () => {
  const token = tokenFor("student");
  const { status } = await call("/recommendations", {
    method: "POST",
    token,
    body: { applicationId: objectId(), content: "x" },
  });
  assert.equal(status, 403);
});

test("la liste des stagiaires est réservée aux entreprises", async () => {
  const token = tokenFor("student");
  const { status } = await call("/recommendations/interns", { token });
  assert.equal(status, 403);
});

test("seul un étudiant peut annuler une candidature", async () => {
  const token = tokenFor("company");
  const { status } = await call(`/applications/${objectId()}/cancel`, {
    method: "PATCH",
    token,
  });
  assert.equal(status, 403);
});

test("la génération IA est réservée aux entreprises", async () => {
  const token = tokenFor("student");
  const { status } = await call("/internships/generate-description", {
    method: "POST",
    token,
    body: { title: "Stage" },
  });
  assert.equal(status, 403);
});

test("mot de passe oublié : réponse générique", async () => {
  test.mock.method(User, "findOne", async () => null);

  const { status, body } = await call("/auth/forgot-password", {
    method: "POST",
    body: { email: "personne@example.com" },
  });

  assert.equal(status, 200);
  assert.match(body.message, /Si un compte/);
});

test("le résumé IA d'un candidat est réservé aux entreprises", async () => {
  const id = objectId();
  assert.equal((await call(`/applications/${id}/summary`, { method: "POST" })).status, 401);

  const token = tokenFor("student");
  assert.equal((await call(`/applications/${id}/summary`, { method: "POST", token })).status, 403);
});

test("les statistiques de compétences sont réservées aux étudiants", async () => {
  assert.equal((await call("/insights/skills")).status, 401);
  const token = tokenFor("company");
  assert.equal((await call("/insights/skills", { token })).status, 403);
});

test("les ressources de formation sont réservées aux étudiants", async () => {
  assert.equal((await call("/resources?skills=React")).status, 401);
  const token = tokenFor("company");
  assert.equal((await call("/resources?skills=React", { token })).status, 403);
});
