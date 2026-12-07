import api from "../api/client"

export async function getOffers(filters = {}) {
  const response = await api.get("/internships", filters)
  return response
}

export async function getOfferById(id) {
  const response = await api.get(`/internships/${id}`)
  return response.internship
}

export async function getCompanyOffers() {
  const response = await api.get("/internships/mine")
  return response.internships
}

export async function createOffer(payload) {
  return api.post("/internships", payload)
}

export async function updateOffer(id, payload) {
  return api.patch(`/internships/${id}`, payload)
}

export async function deleteOffer(id) {
  return api.delete(`/internships/${id}`)
}

// Proposition de description rédigée par l'IA à partir des champs saisis.
export async function generateOfferDescription(fields) {
  const response = await api.post("/internships/generate-description", fields)
  return response.description
}

// US34 : compétences les plus demandées (filtres domaine et ville).
export async function getSkillInsights(filters = {}) {
  return api.get("/insights/skills", filters)
}

// US35 : ressources de formation pour une liste de compétences.
export async function getResources(skills = []) {
  if (!skills.length) return []
  const response = await api.get("/resources", { skills: skills.join(",") })
  return response.items
}
