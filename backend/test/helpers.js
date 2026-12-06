// Environnement minimal : aucun service externe n'est contacté.
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";
process.env.SUPABASE_URL = process.env.SUPABASE_URL || "http://localhost:54321";
process.env.SUPABASE_SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY || "test-service-role-key";
// Valeurs vides : dotenv ne les remplace pas par celles du fichier .env,
// aucun email ni appel IA réel n'est donc possible pendant les tests.
for (const key of [
  "SMTP_HOST",
  "AI_API_KEY",
  "AI_BASE_URL",
  "AI_MODEL",
  "ANTHROPIC_API_KEY",
]) {
  process.env[key] = "";
}

const mongoose = require("mongoose");

const objectId = () => new mongoose.Types.ObjectId().toString();

// Requête Mongoose simulée : chaînable et « awaitable ».
const query = (result) => {
  const chain = {};
  for (const method of ["select", "populate", "sort", "skip", "limit", "lean"]) {
    chain[method] = () => chain;
  }
  chain.cursor = () => ({
    async *[Symbol.asyncIterator]() {
      for (const item of result || []) yield item;
    },
  });
  chain.then = (resolve, reject) => Promise.resolve(result).then(resolve, reject);
  chain.catch = (reject) => Promise.resolve(result).catch(reject);
  return chain;
};

// Réponse Express simulée.
const mockRes = () => {
  const res = { statusCode: 200, body: undefined, headers: {} };
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (body) => {
    res.body = body;
    return res;
  };
  res.set = (key, value) => {
    res.headers[key] = value;
    return res;
  };
  return res;
};

// Exécute un contrôleur et renvoie la réponse et l'erreur éventuelle.
const run = async (handler, req) => {
  const res = mockRes();
  let error = null;
  await handler(req, res, (err) => {
    error = err;
  });
  return { res, error };
};

// Document Mongoose simulé avec save() et deleteOne().
const doc = (fields) => {
  const document = {
    ...fields,
    saved: 0,
    deleted: false,
    async save() {
      document.saved += 1;
      return document;
    },
    async deleteOne() {
      document.deleted = true;
    },
    toObject() {
      const { save, deleteOne, toObject, saved, deleted, ...plain } = document;
      return plain;
    },
  };
  return document;
};

const flush = () => new Promise((resolve) => setImmediate(resolve));

module.exports = { objectId, query, mockRes, run, doc, flush };
