// Recherches insensibles à la casse et aux accents (offres, statistiques).
const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// Variantes accentuées : "securite" doit trouver "Sécurité" et inversement.
const ACCENT_CLASSES = {
  a: "[aàâäáã]",
  c: "[cç]",
  e: "[eéèêë]",
  i: "[iîïí]",
  o: "[oôöóõ]",
  u: "[uùûüú]",
  y: "[yÿ]",
};

// Recherche partielle, insensible à la casse et aux accents.
const looseRegex = (value) => {
  const pattern = value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .split("")
    .map((char) => ACCENT_CLASSES[char] || escapeRegex(char))
    .join("");

  return new RegExp(pattern, "i");
};

module.exports = { escapeRegex, looseRegex };
