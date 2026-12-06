import api from "../api/client"

export async function getMyRecommendations() {
  const response = await api.get("/recommendations/mine")
  return response.recommendations
}

export async function getStudentRecommendations(studentId) {
  const response = await api.get(`/recommendations/student/${studentId}`)
  return response.recommendations
}

export async function createRecommendation(applicationId, content) {
  return api.post("/recommendations", { applicationId, content })
}

export async function updateRecommendation(id, content) {
  return api.patch(`/recommendations/${id}`, { content })
}

export async function deleteRecommendation(id) {
  return api.delete(`/recommendations/${id}`)
}

// Stagiaires de l'entreprise (candidatures acceptées).
export async function getMyInterns() {
  const response = await api.get("/recommendations/interns")
  return response.interns
}
