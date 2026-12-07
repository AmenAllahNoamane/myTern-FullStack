// US35 : charge les ressources de formation de data/resources.json dans la
// collection Resource. Idempotent : une ressource (compétence + lien) est
// mise à jour si elle existe déjà, jamais dupliquée.
//
//   node scripts/seedResources.js            → écrit dans la base (MONGO_URI)
//   node scripts/seedResources.js --dry-run  → vérifie le fichier, sans connexion
require("dotenv").config();
const path = require("path");
const fs = require("fs");
const mongoose = require("mongoose");
const Resource = require("../models/Resource");
const { getDictionary } = require("../utils/skills");

const DATA_PATH = path.join(__dirname, "..", "data", "resources.json");

// Contrôle le fichier et prépare les opérations d'upsert.
const buildOperations = (resources) => {
  const { skills } = getDictionary();
  const errors = [];
  const seen = new Set();

  resources.forEach((item, index) => {
    const where = `#${index} (${item.skill} – ${item.title})`;
    if (!skills.has(item.skill)) errors.push(`${where} : compétence absente de shared/skills.json`);
    if (!/^https:\/\/\S+$/.test(item.url || "")) errors.push(`${where} : lien https invalide`);
    if (!item.title || !item.source) errors.push(`${where} : titre ou source manquant`);
    if (!["débutant", "intermédiaire", "avancé"].includes(item.level)) {
      errors.push(`${where} : niveau invalide`);
    }
    const key = `${item.skill}|${item.url}`;
    if (seen.has(key)) errors.push(`${where} : doublon`);
    seen.add(key);
  });

  const operations = resources.map((item) => ({
    updateOne: {
      filter: { skill: item.skill, url: item.url },
      update: {
        $set: {
          title: item.title,
          source: item.source,
          level: item.level,
          language: item.language || "fr",
          free: item.free !== false,
        },
      },
      upsert: true,
    },
  }));

  const covered = new Set(resources.map((item) => item.skill));
  const uncovered = [...skills.keys()].filter((name) => !covered.has(name));
  return { operations, errors, uncovered };
};

const main = async () => {
  const dryRun = process.argv.includes("--dry-run");
  const { resources } = JSON.parse(fs.readFileSync(DATA_PATH, "utf8"));
  const { operations, errors, uncovered } = buildOperations(resources);

  console.log(`${resources.length} ressources lues.`);
  if (uncovered.length) console.log(`Compétences sans ressource : ${uncovered.join(", ")}`);
  if (errors.length) {
    console.error(errors.join("\n"));
    process.exit(1);
  }
  if (dryRun) {
    console.log("Vérification terminée (--dry-run) : aucune écriture.");
    return;
  }

  await mongoose.connect(process.env.MONGO_URI);
  try {
    const result = await Resource.bulkWrite(operations, { ordered: false });
    console.log(
      `Ressources ajoutées : ${result.upsertedCount}, mises à jour : ${result.modifiedCount}.`
    );
  } finally {
    await mongoose.disconnect();
  }
};

if (require.main === module) {
  main().catch((error) => {
    console.error("Seed des ressources impossible :", error.message);
    process.exit(1);
  });
}

module.exports = { buildOperations };
