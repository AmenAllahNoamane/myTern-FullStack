import api from "../api/client"

export async function login(credentials) {
  return api.post("/auth/login", {
    email: credentials.email,
    password: credentials.password,
  })
}

export async function register(payload) {
  const body = {
    fullName: payload.fullName,
    email: payload.email,
    password: payload.password,
    role: payload.role,
  }
  if (payload.role === "company") {
    body.companyProfile = { companyName: payload.companyName }
  }
  return api.post("/auth/register", body)
}

export async function logout() {
  return api.post("/auth/logout")
}

export async function forgotPassword(email) {
  return api.post("/auth/forgot-password", { email })
}

export async function resetPassword(token, password) {
  return api.post("/auth/reset-password", { token, password })
}
