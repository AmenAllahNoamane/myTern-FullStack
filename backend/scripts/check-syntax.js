// Vérifie la syntaxe de tous les fichiers JavaScript du backend.
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const IGNORED = new Set(["node_modules", ".git"]);

const collect = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (IGNORED.has(entry.name)) return [];
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) return collect(fullPath);
    return entry.name.endsWith(".js") ? [fullPath] : [];
  });

let failed = 0;
for (const file of collect(ROOT)) {
  try {
    execFileSync(process.execPath, ["--check", file], { stdio: "pipe" });
  } catch (error) {
    failed += 1;
    console.error(error.stderr.toString());
  }
}

if (failed) {
  console.error(`${failed} fichier(s) en erreur.`);
  process.exit(1);
}
console.log("Syntaxe valide.");
