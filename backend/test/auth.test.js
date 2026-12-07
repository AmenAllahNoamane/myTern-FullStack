const { run, query, objectId } = require("./helpers");
const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

const app = require("../app");
const User = require("../models/User");
const { register, login } = require("../controllers/authController");

test.afterEach(() => test.mock.restoreAll());

const valid = {
  fullName: "Amina Ben Salah",
  email: "  Amina@Example.com ",
  password: "motdepasse1",
  role: "student",
};

// --- US01 : inscription ---------------------------------------------------

test("US01 : inscription étudiant → rôle enregistré, email normalisé, jeton renvoyé", async () => {
  test.mock.method(User, "findOne", async () => null);
  let created;
  test.mock.method(User, "create", async (data) => {
    created = data;
    return { _id: objectId(), ...data };
  });

  const { res } = await run(register, { body: valid });

  assert.equal(res.statusCode, 201);
  assert.equal(created.role, "student");
  assert.equal(created.email, "amina@example.com");
  assert.deepEqual(created.studentProfile, {});
  assert.equal(res.body.user.role, "student");
  assert.equal(jwt.verify(res.body.token, process.env.JWT_SECRET).role, "student");
});

test("US01 : inscription entreprise → nom d'entreprise obligatoire", async () => {
  test.mock.method(User, "findOne", async () => null);
  const { res } = await run(register, { body: { ...valid, role: "company" } });
  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /entreprise/);
});

test("US01 : email déjà utilisé → 409", async () => {
  test.mock.method(User, "findOne", async () => ({ _id: objectId() }));
  const { res } = await run(register, { body: valid });
  assert.equal(res.statusCode, 409);
});

for (const [label, body, pattern] of [
  ["email mal formé", { ...valid, email: "amina@" }, /email valide/],
  ["mot de passe trop court", { ...valid, password: "court" }, /entre 8 et 128/],
  ["mot de passe trop long", { ...valid, password: "x".repeat(129) }, /entre 8 et 128/],
  ["rôle invalide", { ...valid, role: "admin" }, /Rôle invalide/],
  ["nom trop court", { ...valid, fullName: " A " }, /entre 2 et 100/],
  ["champ manquant", { ...valid, password: "" }, /obligatoires/],
]) {
  test(`US01 : ${label} → 400 sans création de compte`, async () => {
    const create = test.mock.method(User, "create", async () => ({}));
    test.mock.method(User, "findOne", async () => null);
    const { res } = await run(register, { body });
    assert.equal(res.statusCode, 400);
    assert.match(res.body.message, pattern);
    assert.equal(create.mock.callCount(), 0);
  });
}

// --- US02 : connexion et déconnexion -----------------------------------------

const userWithPassword = (ok) => ({
  _id: objectId(),
  fullName: "Amina",
  email: "amina@example.com",
  role: "student",
  isActive: true,
  studentProfile: {},
  comparePassword: async () => ok,
});

test("US02 : identifiants corrects → jeton du rôle", async () => {
  test.mock.method(User, "findOne", () => ({ select: async () => userWithPassword(true) }));
  const { res } = await run(login, { body: { email: "amina@example.com", password: "motdepasse1" } });
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.user.role, "student");
  assert.ok(res.body.token);
});

test("US02 : identifiants incorrects → message d'erreur clair", async () => {
  test.mock.method(User, "findOne", () => ({ select: async () => userWithPassword(false) }));
  const { res } = await run(login, { body: { email: "amina@example.com", password: "faux" } });
  assert.equal(res.statusCode, 401);
  assert.equal(res.body.message, "Email ou mot de passe incorrect.");
});

test("US02 : la déconnexion termine la session côté serveur", async () => {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  try {
    const user = { _id: objectId(), role: "student", isActive: true, sessionsRevokedAt: null };
    test.mock.method(User, "findById", () => query(user));
    test.mock.method(User, "updateOne", async (filter, update) => {
      user.sessionsRevokedAt = update.$set.sessionsRevokedAt;
      return { matchedCount: 1 };
    });
    // Jeton émis il y a 5 s.
    const token = jwt.sign(
      { id: user._id, role: "student", iat: Math.floor(Date.now() / 1000) - 5 },
      process.env.JWT_SECRET
    );
    const auth = { Authorization: `Bearer ${token}` };

    const logout = await fetch(`${base}/auth/logout`, { method: "POST", headers: auth });
    assert.equal(logout.status, 200);
    assert.ok(user.sessionsRevokedAt instanceof Date);

    // Le même jeton est désormais refusé.
    const after = await fetch(`${base}/auth/logout`, { method: "POST", headers: auth });
    assert.equal(after.status, 401);
    assert.match((await after.json()).message, /Session terminée/);
  } finally {
    server.close();
  }
});

test("US02 : pages protégées inaccessibles sans connexion", async () => {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  try {
    for (const path of ["/profile", "/internships", "/applications/student", "/notifications"]) {
      assert.equal((await fetch(`${base}${path}`)).status, 401, path);
    }
    const bad = await fetch(`${base}/profile`, { headers: { Authorization: "Bearer faux" } });
    assert.equal(bad.status, 401);
  } finally {
    server.close();
  }
});
