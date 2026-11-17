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
