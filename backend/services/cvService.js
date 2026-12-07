// Client du microservice Python cv-service (analyse de CV et résumé candidat).
// L'IA est un plus : chaque appel peut échouer sans bloquer la plateforme,
// les appelants transforment l'erreur en statut « failed » ou en message clair.

const DEFAULT_URL = "http://127.0.0.1:8000";
const ANALYZE_TIMEOUT_MS = 30000;
const SUMMARIZE_TIMEOUT_MS = 30000;

class CvServiceError extends Error {
  constructor(message, statusCode = 503) {
    super(message);
    this.name = "CvServiceError";
    this.statusCode = statusCode;
  }
}

const baseUrl = () => (process.env.CV_SERVICE_URL || DEFAULT_URL).replace(/\/$/, "");

// fetch remplaçable dans les tests.
let fetchImpl = (...args) => fetch(...args);
const setFetch = (custom) => {
  fetchImpl = custom || ((...args) => fetch(...args));
};

const call = async (path, options, timeoutMs) => {
  let response;
  try {
    response = await fetchImpl(`${baseUrl()}${path}`, {
      ...options,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    if (error?.name === "TimeoutError" || error?.name === "AbortError") {
      throw new CvServiceError("Le service d'analyse IA n'a pas répondu à temps.", 504);
    }
    throw new CvServiceError("Le service d'analyse IA est injoignable.", 503);
  }

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = typeof payload?.detail === "string" ? payload.detail : "";
    // 4xx du service (PDF illisible, scanné…) : erreur liée au document.
    const status = response.status >= 500 ? response.status : 422;
    throw new CvServiceError(detail || "Le service d'analyse IA a renvoyé une erreur.", status);
  }
  return payload;
};

/**
 * POST /analyze : renvoie { source, skills, unknown_skills, domain, education,
 * city, text, model, warning, processing_ms }.
 */
const analyzeCv = async (buffer, fileName = "cv.pdf") => {
  const form = new FormData();
  form.append("file", new Blob([buffer], { type: "application/pdf" }), fileName);
  return call("/analyze", { method: "POST", body: form }, ANALYZE_TIMEOUT_MS);
};

/**
 * POST /summarize : renvoie { points_forts, manques, acquises, manquantes, resume, model }.
 */
const summarizeCandidate = async ({ cvText, offerDescription, offerSkills }) =>
  call(
    "/summarize",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cv_text: cvText,
        offer_description: offerDescription,
        offer_skills: offerSkills || [],
      }),
    },
    SUMMARIZE_TIMEOUT_MS
  );

module.exports = {
  analyzeCv,
  summarizeCandidate,
  CvServiceError,
  setFetch,
};
