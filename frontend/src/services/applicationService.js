import api from "../api/client"

export async function getStudentApplications() {
  const response = await api.get("/applications/student")
  return response.applications
}

export async function getCompanyApplications(internshipId = "") {
  const response = await api.get("/applications/company", { internshipId })
  return response.applications
}

export async function applyToOffer(internshipId, file, coverLetter) {
  const body = new FormData()
  body.append("internshipId", internshipId)
  if (file) body.append("cv", file)
  if (coverLetter) body.append("coverLetter", coverLetter)
  return api.post("/applications", body)
}

export async function getApplicationCoverLetter(id) {
  return api.get(`/applications/${id}/cover-letter`)
}

export async function preselectApplication(id) {
  return api.patch(`/applications/${id}/preselect`)
}

export async function getApplicationCv(id) {
  return api.get(`/applications/${id}/cv`)
}

export async function updateApplicationStatus(id, status) {
  return api.patch(`/applications/${id}/status`, { status })
}

export async function cancelApplication(id) {
  return api.patch(`/applications/${id}/cancel`)
}

// US32 : résumé IA du candidat (dernier résumé enregistré, puis génération).
export async function getCandidateSummary(applicationId) {
  const response = await api.get(`/applications/${applicationId}/summary`)
  return response.summary
}

export async function generateCandidateSummary(applicationId) {
  const response = await api.post(`/applications/${applicationId}/summary`)
  return response.summary
}
