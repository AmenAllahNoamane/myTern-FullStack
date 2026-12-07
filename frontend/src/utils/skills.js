// Manipulation locale de la liste de compétences (US06).
// La normalisation définitive (Node.js = nodejs…) est faite par le backend
// avec shared/skills.json ; ici on évite seulement les doublons évidents.
export const skillKey = (value) =>
  String(value ?? "")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[_\-'’]/g, " ")
    .replace(/\s+/g, " ")
    .trim()

export const MAX_SKILLS = 50

export const hasSkill = (skills, value) =>
  skills.some((skill) => skillKey(skill) === skillKey(value))

export const addSkill = (skills, value) => {
  const label = String(value ?? "").replace(/\s+/g, " ").trim().slice(0, 60)
  if (!label || hasSkill(skills, label) || skills.length >= MAX_SKILLS) return skills
  return [...skills, label]
}

export const removeSkill = (skills, value) =>
  skills.filter((skill) => skillKey(skill) !== skillKey(value))

// Renomme sur place ; si le nouveau nom existe déjà, l'ancien est retiré.
export const renameSkill = (skills, previous, next) => {
  const label = String(next ?? "").replace(/\s+/g, " ").trim().slice(0, 60)
  if (!label) return removeSkill(skills, previous)
  if (skillKey(label) !== skillKey(previous) && hasSkill(skills, label)) {
    return removeSkill(skills, previous)
  }
  return skills.map((skill) => (skillKey(skill) === skillKey(previous) ? label : skill))
}

// Suggestions de l'analyse encore absentes de la liste.
export const pendingSuggestions = (suggestions = [], skills = []) =>
  suggestions.filter((skill) => !hasSkill(skills, skill))
