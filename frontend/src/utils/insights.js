// Couleurs des séries (ordre fixe, jamais recyclé). Palette validée avec le
// script validate_palette.js (daltonisme, contraste ≥ 3:1 sur fond blanc).
export const CHART_SERIES = ["#1f6fb5", "#e65826", "#2a9d8f", "#b5832a", "#8e5ba8"]

const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."]

// « 2026-07 » → « juil. 2026 »
export const formatMonth = (value) => {
  const [year, month] = String(value || "").split("-").map(Number)
  if (!year || !month || month < 1 || month > 12) return String(value || "")
  return `${MONTHS[month - 1]} ${year}`
}
