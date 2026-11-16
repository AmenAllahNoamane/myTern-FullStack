import { Sprout } from "lucide-react"
import Card from "./Card"

export default function EmptyState({
  title = "Rien par ici, pour le moment",
  text = "De belles opportunités poussent chaque jour. Revenez bientôt.",
  action,
}) {
  return (
    <Card className="grid place-items-center py-14 text-center">
      <div className="mb-4 grid h-16 w-16 place-items-center rounded-full bg-[var(--safran-soft)] text-[var(--figue)]">
        <Sprout size={30} />
      </div>
      <h3 className="font-title text-xl font-extrabold">{title}</h3>
      <p className="mb-5 max-w-md text-sm text-[var(--olive-muted)]">{text}</p>
      {action}
    </Card>
  )
}
