require("./helpers");
const test = require("node:test");
const assert = require("node:assert/strict");

const {
  buildPasswordResetEmail,
  sendPasswordResetEmail,
  setTransport,
} = require("../services/emailService");

test("l'email de réinitialisation contient le lien et échappe le HTML", () => {
  const email = buildPasswordResetEmail({
    fullName: "<script>alert(1)</script>",
    resetUrl: "http://localhost:5173/reinitialiser-mot-de-passe?token=abc&x=1",
    expiresInMinutes: 30,
  });

  assert.match(email.subject, /Réinitialisation/);
  assert.match(email.text, /token=abc&x=1/);
  assert.match(email.text, /30 minutes/);
  assert.doesNotMatch(email.html, /<script>/);
  assert.match(email.html, /token=abc&amp;x=1/);
});

test("sendPasswordResetEmail passe par le transport configuré", async () => {
  const sent = [];
  setTransport({ sendMail: async (message) => sent.push(message) });

  await sendPasswordResetEmail({
    to: "etudiant@example.com",
    fullName: "Sami",
    resetUrl: "http://localhost/reset?token=1",
    expiresInMinutes: 30,
  });

  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, "etudiant@example.com");
  assert.ok(sent[0].from);
  assert.ok(sent[0].html);
  setTransport(null);
});
