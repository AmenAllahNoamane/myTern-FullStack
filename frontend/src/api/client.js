
const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/$/, "");

// Récupérer le token JWT de l'utilisateur connecté
function getToken() {
  try {
    return JSON.parse(
      localStorage.getItem("mytern_session")
    )?.token || "";
  } catch {
    return "";
  }
}

// Construire l'URL complète de la requête
function buildUrl(path, query) {
  const url = new URL(`${API_URL}${path}`);

  Object.entries(query || {}).forEach(([key, value]) => {
    if (value !== "" && value !== undefined && value !== null) {
      url.searchParams.set(key, String(value));
    }
  });

  return url.toString();
}

// Envoyer une requête HTTP au backend
async function request(path, options = {}) {
  const token = getToken();
  const isFormData = options.body instanceof FormData;

  const headers = new Headers(options.headers);

  headers.set("Accept", "application/json");

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  if (options.body && !isFormData) {
    headers.set("Content-Type", "application/json");
  }

  let response;

  // Mode démo (VITE_USE_MOCK=true) : API simulée dans le navigateur, sans
  // backend ni base de données. Utilisé par les tests Playwright.
  if (import.meta.env.VITE_USE_MOCK === "true") {
    const { handleMockRequest } = await import("./mock/server.js");
    const query = Object.fromEntries(
      Object.entries(options.query || {})
        .filter(([, value]) => value !== "" && value !== undefined && value !== null)
        .map(([key, value]) => [key, String(value)])
    );
    const result = await handleMockRequest({
      method: options.method || "GET",
      path: `/api${path}`,
      body: options.body,
      query,
      headers,
    });
    response = new Response(JSON.stringify(result.body), {
      status: result.status,
      headers: { "Content-Type": "application/json" },
    });
  } else {
    try {
      response = await fetch(buildUrl(path, options.query), {
        method: options.method || "GET",
        headers,
        body: options.body
          ? isFormData
            ? options.body
            : JSON.stringify(options.body)
          : undefined,
      });
    } catch {
      throw new Error(
        "Impossible de joindre le serveur. Vérifiez votre connexion puis réessayez."
      );
    }
  }

  // Lire la réponse JSON du backend
  const payload = await response.json().catch(() => ({}));

  // Gérer les erreurs HTTP
  if (!response.ok) {
    if (
      response.status === 401 &&
      !path.startsWith("/auth/login")
    ) {
      localStorage.removeItem("mytern_session");

      window.dispatchEvent(
        new CustomEvent("mytern:unauthorized")
      );
    }

    const error = new Error(
      payload.message || "Une erreur interne est survenue."
    );

    error.status = response.status;

    throw error;
  }

  return payload;
}

// Méthodes HTTP réutilisables
const api = {
  get: (path, query) =>
    request(path, { query }),

  post: (path, body) =>
    request(path, { method: "POST", body }),

  put: (path, body) =>
    request(path, { method: "PUT", body }),

  patch: (path, body) =>
    request(path, { method: "PATCH", body }),

  delete: (path) =>
    request(path, { method: "DELETE" }),
};

export default api;
