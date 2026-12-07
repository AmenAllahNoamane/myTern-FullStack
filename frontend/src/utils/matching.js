// Code couleur du score de compatibilité (US29 / US30).
// Seuils identiques au backend (services/matching.js) : 70 et 40.
export const matchLevel = (score) =>
  score >= 70 ? "high" : score >= 40 ? "medium" : "low"

export const MATCH_STYLES = {
  high: {
    label: "Très compatible",
    className: "bg-[var(--success-soft)] text-[var(--success)]",
    color: "var(--success)",
  },
  medium: {
    label: "Compatible",
    className: "bg-[var(--figue-soft)] text-[var(--figue)]",
    color: "var(--figue)",
  },
  low: {
    label: "Peu compatible",
    className: "bg-[var(--corail-soft)] text-[var(--corail-hover)]",
    color: "var(--corail)",
  },
}

export const matchStyle = (score) => MATCH_STYLES[matchLevel(score)]

// Tri local des candidatures : score décroissant, puis la plus ancienne.
export const compareApplications = (mode) => (a, b) => {
  if (mode === "date") return new Date(b.appliedAt) - new Date(a.appliedAt)
  return (
    (b.match?.score ?? -1) - (a.match?.score ?? -1) ||
    new Date(a.appliedAt) - new Date(b.appliedAt)
  )
}
