// Libellé relatif d'une date : « à l'instant », « il y a 5 min », etc.
export function timeAgo(value, now = Date.now()) {
  const date = new Date(value).getTime()
  if (Number.isNaN(date)) return ""

  const seconds = Math.max(0, Math.round((now - date) / 1000))
  if (seconds < 60) return "à l'instant"

  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `il y a ${minutes} min`

  const hours = Math.round(minutes / 60)
  if (hours < 24) return `il y a ${hours} h`

  const days = Math.round(hours / 24)
  if (days < 7) return days === 1 ? "hier" : `il y a ${days} jours`

  return new Intl.DateTimeFormat("fr-TN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value))
}

// Compteur affiché sur la cloche : au-delà de 99, « 99+ ».
export function formatBadgeCount(count) {
  if (!count || count < 0) return ""
  return count > 99 ? "99+" : String(count)
}

// Seuls les chemins internes de l'application sont suivis.
export function safeInternalLink(link) {
  return typeof link === "string" && /^\/(?!\/)/.test(link) ? link : null
}
