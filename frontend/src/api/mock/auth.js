import { getDb } from "./db.js"

const encode = (value) =>
  btoa(unescape(encodeURIComponent(JSON.stringify(value))))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "")

const decode = (value) => {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/")
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=")
  return JSON.parse(decodeURIComponent(escape(atob(padded))))
}

export function createToken(user) {
  const now = Math.floor(Date.now() / 1000)
  const payload = {
    id: user._id,
    role: user.role,
    iat: now,
    exp: now + 24 * 60 * 60,
  }
  return `${encode({ alg: "none", typ: "JWT" })}.${encode(payload)}.${encode({
    mock: true,
    id: user._id,
  })}`
}

function authenticationError(message) {
  return { error: { status: 401, message } }
}

export function authenticate(headers) {
  const authorization =
    headers?.get?.("Authorization") || headers?.Authorization || ""
  if (!authorization.startsWith("Bearer ")) {
    return authenticationError("Authentification requise.")
  }

  const token = authorization.slice(7)
  try {
    const parts = token.split(".")
    if (parts.length !== 3) throw new Error("invalid")
    const payload = decode(parts[1])
    const signature = decode(parts[2])
    if (
      signature.mock !== true ||
      signature.id !== payload.id ||
      !payload.id ||
      !payload.role ||
      payload.exp <= Math.floor(Date.now() / 1000)
    ) {
      throw new Error("invalid")
    }
    const user = getDb().users.find((item) => item._id === payload.id)
    if (!user || !user.isActive) {
      return authenticationError("Compte inexistant ou désactivé.")
    }
    return { user, payload }
  } catch {
    return authenticationError("Session invalide ou expirée.")
  }
}

export function authorize(headers, roles) {
  const result = authenticate(headers)
  if (result.error) return result
  if (roles && !roles.includes(result.user.role)) {
    return {
      error: {
        status: 403,
        message: "Vous n'avez pas l'autorisation d'effectuer cette action.",
      },
    }
  }
  return result
}

export function publicUser(user) {
  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
  }
}
