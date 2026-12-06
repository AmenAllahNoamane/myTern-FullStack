import api from "../api/client"

// Page publique d'une entreprise (sans connexion).
export async function getPublicCompany(id) {
  return api.get(`/companies/${id}`)
}
