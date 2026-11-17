import api from "../api/client"

export async function uploadCv(file) {
  const body = new FormData()
  body.append("cv", file)
  return api.post("/cv", body)
}

export async function getProfile() {
  const response = await api.get("/profile")
  return response.profile
}

export async function updateProfile(payload) {
  return api.patch("/profile", payload)
}

export async function uploadAvatar(file) {
  const body = new FormData()
  body.append("avatar", file)
  return api.post("/profile/avatar", body)
}

export async function getProfileCvUrl() {
  return api.get("/profile/cv")
}
