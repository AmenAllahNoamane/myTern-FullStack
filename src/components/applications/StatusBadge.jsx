import { statusStyles } from "../../styles/theme"

const labels = {
  pending: "En attente",
  preselected: "Présélectionné",
  accepted: "Acceptée",
  rejected: "Refusée",
  cancelled: "Annulée",
}

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${statusStyles[labels[status]] || "badge-cancelled"}`}
    >
      {labels[status] || status}
    </span>
  )
}
