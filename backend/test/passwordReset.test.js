const { run, query, doc, objectId } = require("./helpers");
const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

const User = require("../models/User");
const { forgotPassword, resetPassword } = require("../controllers/authController");
const protect = require("../middleware/authMiddleware");
const { setTransport } = require("../services/emailService");
const { hashToken } = require("../utils/tokens");

test.afterEach(() => {
  test.mock.restoreAll();
  setTransport(null);
});

test("forgot-password : email invalide refusé", async () => {
  const { res } = await run(forgotPassword, { body: { email: "pas-un-email" } });
  assert.equal(res.statusCode, 400);
});

test("forgot-password : compte inconnu, réponse générique sans email", async () => {
  const sent = [];
  setTransport({ sendMail: async (message) => sent.push(message) });
  test.mock.method(User, "findOne", async () => null);

  const { res } = await run(forgotPassword, { body: { email: "inconnu@example.com" } });

  assert.equal(res.statusCode, 200);
  assert.match(res.body.message, /Si un compte/);
  assert.equal(sent.length, 0);
});

test("forgot-password : enregistre l'empreinte du jeton et envoie le lien", async () => {
  const sent = [];
  setTransport({ sendMail: async (message) => sent.push(message) });
  const user = doc({ email: "sami@example.com", fullName: "Sami" });
  let filter;
  test.mock.method(User, "findOne", async (value) => {
    filter = value;
    return user;
  });

  const { res } = await run(forgotPassword, { body: { email: " Sami@Example.com " } });

  assert.equal(res.statusCode, 200);
  assert.deepEqual(filter, { email: "sami@example.com", isActive: true });
  assert.equal(sent.length, 1);

  const token = sent[0].text.match(/token=([a-f0-9]{64})/)[1];
  assert.equal(user.passwordResetTokenHash, hashToken(token));
  assert.ok(user.passwordResetExpires > new Date());
  assert.ok(user.passwordResetExpires <= new Date(Date.now() + 30 * 60 * 1000));
  assert.equal(user.saved, 1);
});

test("forgot-password : échec d'envoi, jeton effacé et 503", async () => {
  setTransport({
    sendMail: async () => {
      throw new Error("SMTP indisponible");
    },
  });
  const user = doc({ email: "sami@example.com", fullName: "Sami" });
  test.mock.method(User, "findOne", async () => user);
  test.mock.method(console, "error", () => {});

  const { res } = await run(forgotPassword, { body: { email: "sami@example.com" } });

  assert.equal(res.statusCode, 503);
  assert.equal(user.passwordResetTokenHash, undefined);
  assert.equal(user.passwordResetExpires, undefined);
});

test("reset-password : jeton mal formé refusé", async () => {
  const { res } = await run(resetPassword, {
    body: { token: { $ne: null }, password: "nouveau-mdp" },
  });
  assert.equal(res.statusCode, 400);
});

test("reset-password : mot de passe trop court refusé", async () => {
  const { res } = await run(resetPassword, {
    body: { token: "a".repeat(64), password: "court" },
  });
  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /8/);
});

test("reset-password : jeton expiré ou inconnu refusé", async () => {
  test.mock.method(User, "findOne", () => query(null));

  const { res } = await run(resetPassword, {
    body: { token: "a".repeat(64), password: "nouveau-mdp" },
  });

  assert.equal(res.statusCode, 400);
  assert.match(res.body.message, /invalide ou a expiré/);
});

test("reset-password : change le mot de passe et invalide le jeton", async () => {
  const token = "b".repeat(64);
  const user = doc({
    passwordResetTokenHash: hashToken(token),
    passwordResetExpires: new Date(Date.now() + 60000),
  });
  let filter;
  test.mock.method(User, "findOne", (value) => {
    filter = value;
    return query(user);
  });

  const { res } = await run(resetPassword, {
    body: { token, password: "nouveau-mdp" },
  });

  assert.equal(res.statusCode, 200);
  assert.equal(filter.passwordResetTokenHash, hashToken(token));
  assert.ok(filter.passwordResetExpires.$gt instanceof Date);
  assert.equal(user.password, "nouveau-mdp");
  assert.equal(user.passwordResetTokenHash, undefined);
  assert.equal(user.passwordResetExpires, undefined);
  assert.ok(user.passwordChangedAt instanceof Date);
  assert.equal(user.saved, 1);
});

const authenticate = async (user, issuedAt) => {
  const token = jwt.sign(
    { id: user._id, role: user.role, iat: issuedAt },
    process.env.JWT_SECRET
  );
  test.mock.method(User, "findById", () => query(user));
  const req = { headers: { authorization: `Bearer ${token}` } };
  let nextCalled = false;
  const { mockRes } = require("./helpers");
  const res = mockRes();
  await protect(req, res, () => {
    nextCalled = true;
  });
  return { req, res, nextCalled };
};

test("une session ouverte avant le changement de mot de passe est révoquée", async () => {
  const user = {
    _id: objectId(),
    role: "student",
    isActive: true,
    passwordChangedAt: new Date(),
  };
  const issuedAt = Math.floor(Date.now() / 1000) - 3600;

  const { res, nextCalled } = await authenticate(user, issuedAt);

  assert.equal(nextCalled, false);
  assert.equal(res.statusCode, 401);
});

test("une session ouverte après le changement de mot de passe reste valide", async () => {
  const user = {
    _id: objectId(),
    role: "student",
    isActive: true,
    passwordChangedAt: new Date(Date.now() - 3600 * 1000),
  };

  const { req, nextCalled } = await authenticate(user, Math.floor(Date.now() / 1000));

  assert.equal(nextCalled, true);
  assert.equal(req.user.role, "student");
});
