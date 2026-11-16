import api from "../api/client"

export async function uploadCv(file) {
  const body = new FormData()
  body.append("cv", file)
  return api.post("/cv", body)
}
