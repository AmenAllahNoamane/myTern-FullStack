export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 128
export const RECOMMENDATION_MIN_LENGTH = 30
export const RECOMMENDATION_MAX_LENGTH = 2000

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function isValidEmail(value) {
  return EMAIL_PATTERN.test(String(value || "").trim())
}

// Message d'erreur pour un nouveau mot de passe, ou chaîne vide si valide.
export function validateNewPassword(password, confirmation) {
  if (!password) return "Choisissez un nouveau mot de passe."
  if (password.length < PASSWORD_MIN_LENGTH)
    return `Votre mot de passe doit contenir au moins ${PASSWORD_MIN_LENGTH} caractères.`
  if (password.length > PASSWORD_MAX_LENGTH)
    return `Votre mot de passe ne doit pas dépasser ${PASSWORD_MAX_LENGTH} caractères.`
  if (password !== confirmation)
    return "Les deux mots de passe ne correspondent pas."
  return ""
}

export function validateRecommendation(content) {
  const length = String(content || "").trim().length
  if (length < RECOMMENDATION_MIN_LENGTH)
    return `Rédigez au moins ${RECOMMENDATION_MIN_LENGTH} caractères (${length}/${RECOMMENDATION_MIN_LENGTH}).`
  if (length > RECOMMENDATION_MAX_LENGTH)
    return `La recommandation ne doit pas dépasser ${RECOMMENDATION_MAX_LENGTH} caractères.`
  return ""
}
