import api from "../api/client"

export async function getFavoriteIds() {
  const response = await api.get("/favorites/ids")
  return response.ids
}

export async function getFavorites() {
  const response = await api.get("/favorites")
  return response.favorites
}

export async function addFavorite(internshipId) {
  return api.put(`/favorites/${internshipId}`)
}

export async function removeFavorite(internshipId) {
  return api.delete(`/favorites/${internshipId}`)
}
