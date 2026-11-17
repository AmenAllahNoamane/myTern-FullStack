const { createSignedUrl } = require("./storage");

// Informations d'une entreprise visibles par les étudiants.
// Le téléphone et l'adresse du compte restent privés.
const COMPANY_PUBLIC_FIELDS = [
  "fullName",
  "companyProfile.companyName",
  "companyProfile.sector",
  "companyProfile.size",
  "companyProfile.city",
  "companyProfile.website",
  "companyProfile.description",
  "companyProfile.logoPath",
].join(" ");

const LOGO_URL_TTL = 60 * 60; // 1 h

/**
 * Remplace companyProfile.logoPath par un lien temporaire `logoUrl`
 * sur chaque document. Chaque document reçoit sa propre copie de
 * l'entreprise (un même objet peut être partagé entre plusieurs offres).
 * Une seule URL est signée par logo.
 */
const attachCompanyLogos = async (items, key = "company") => {
  const urls = new Map();

  return Promise.all(
    items.map(async (item) => {
      const plain = typeof item.toObject === "function" ? item.toObject() : { ...item };
      const company = plain[key];
      if (!company || typeof company !== "object") return plain;

      const { logoPath, ...companyProfile } = company.companyProfile || {};

      let logoUrl = "";
      if (logoPath) {
        if (!urls.has(logoPath)) {
          urls.set(
            logoPath,
            createSignedUrl(logoPath, LOGO_URL_TTL).catch((error) => {
              console.error("Lien logo indisponible :", error.message);
              return "";
            })
          );
        }
        logoUrl = await urls.get(logoPath);
      }

      plain[key] = { ...company, companyProfile, logoUrl };
      return plain;
    })
  );
};

module.exports = { COMPANY_PUBLIC_FIELDS, attachCompanyLogos };
