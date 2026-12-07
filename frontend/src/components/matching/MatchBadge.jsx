import { Gauge } from "lucide-react"
import { cn } from "../../utils/helpers"
import { matchStyle } from "../../utils/matching"

// Pastille « 72 % » colorée selon le niveau de compatibilité (US29 / US30).
export default function MatchBadge({ match, className = "", showLabel = false }) {
  if (!match || typeof match.score !== "number") return null
  const style = matchStyle(match.score)
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold",
        style.className,
        className,
      )}
      title={`Compatibilité : ${match.score} % (${style.label.toLowerCase()})`}
    >
      <Gauge size={14} />
      {match.score} %{showLabel && <span className="font-bold">· {style.label}</span>}
    </span>
  )
}
