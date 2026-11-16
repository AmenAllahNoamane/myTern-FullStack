import api from "../api/client"

export async function getStudentApplications() {
  const response = await api.get("/applications/student")
  return response.applications
}

export async function getCompanyApplications(internshipId = "") {
  const response = await api.get("/applications/company", { internshipId })
  return response.applications
}

export async function applyToOffer(internshipId, file) {
  const body = new FormData()
  body.append("internshipId", internshipId)
  if (file) body.append("cv", file)
  return api.post("/applications", body)
}

export async function preselectApplication(id) {
  return api.patch(`/applications/${id}/preselect`)
}

export async function getApplicationCv(id) {
  return api.get(`/applications/${id}/cv`)
}
