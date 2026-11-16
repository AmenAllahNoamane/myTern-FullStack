export const theme = {
  colors: {
    primary: "var(--figue)",
    primarySoft: "var(--figue-soft)",
    secondary: "var(--corail)",
    secondarySoft: "var(--corail-soft)",
    ai: "var(--safran)",
    aiSoft: "var(--safran-soft)",
    background: "var(--creme)",
    surface: "var(--papier)",
    text: "var(--encre)",
    muted: "var(--olive-muted)",
    border: "var(--border)",
    success: "var(--success)",
    danger: "var(--danger)",
  },
  radius: {
    sm: "var(--r-sm)",
    md: "var(--r-md)",
    lg: "var(--r-lg)",
    xl: "var(--r-xl)",
  },
  shadow: { soft: "var(--shadow-soft)", lift: "var(--shadow-lift)" },
  fonts: { title: "var(--font-title)", body: "var(--font-body)" },
}

export const statusStyles = {
  "En attente": "badge-waiting",
  Présélectionné: "badge-shortlisted",
  Acceptée: "badge-accepted",
  Refusée: "badge-rejected",
  Annulée: "badge-cancelled",
}
