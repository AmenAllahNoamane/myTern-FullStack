const crypto = require("crypto");

// Jeton aléatoire envoyé par email et son empreinte stockée en base.
const createResetToken = () => {
  const token = crypto.randomBytes(32).toString("hex");
  return { token, hash: hashToken(token) };
};

const hashToken = (token) =>
  crypto.createHash("sha256").update(String(token)).digest("hex");

// Format attendu : 64 caractères hexadécimaux.
const isResetTokenFormat = (token) =>
  typeof token === "string" && /^[a-f0-9]{64}$/.test(token);

module.exports = { createResetToken, hashToken, isResetTokenFormat };
