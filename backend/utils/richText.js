const sanitizeHtml = require("sanitize-html");

// Couleurs autorisées dans les descriptions : celles de la charte graphique.
const ALLOWED_COLORS = [
  /^#(1a1a1a|e65826|173b57|502108|17663a|6b7280)$/i,
  /^rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)$/,
];

// Seules les balises produites par l'éditeur sont conservées :
// tout script, lien ou attribut d'événement est supprimé.
const OPTIONS = {
  allowedTags: [
    "p", "br", "strong", "b", "em", "i", "u", "s",
    "h2", "h3", "ul", "ol", "li", "blockquote", "span",
  ],
  allowedAttributes: { span: ["style"] },
  allowedStyles: { span: { color: ALLOWED_COLORS } },
  disallowedTagsMode: "discard",
};

const sanitizeRichText = (html) => sanitizeHtml(String(html || ""), OPTIONS).trim();

// Texte brut, pour vérifier qu'une description n'est pas vide.
const toPlainText = (html) =>
  sanitizeHtml(String(html || ""), { allowedTags: [], allowedAttributes: {} })
    .replace(/&nbsp;/g, " ")
    .trim();

module.exports = { sanitizeRichText, toPlainText };
