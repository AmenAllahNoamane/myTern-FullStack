import { useState } from "react"
import { Heart } from "lucide-react"
import useFavorites from "../../hooks/useFavorites"
import Toast from "../common/Toast"
import { cn } from "../../utils/helpers"

// Cœur ajout / retrait des favoris. Invisible hors de l'espace étudiant.
export default function FavoriteButton({ offerId, withLabel = false, className = "" }) {
  const favorites = useFavorites()
  const [toast, setToast] = useState(null)

  if (!favorites || !offerId) return null

  const active = favorites.isFavorite(offerId)
  const busy = favorites.isPending(offerId)
  const label = active ? "Retirer des favoris" : "Ajouter aux favoris"

  const toggle = async (event) => {
    event.preventDefault()
    event.stopPropagation()
    try {
      const message = await favorites.toggleFavorite(offerId)
      if (message) setToast({ message, variant: "success" })
    } catch (error) {
      setToast({
        message: error.message || "Impossible de modifier vos favoris.",
        variant: "error",
      })
    }
    setTimeout(() => setToast(null), 2500)
  }

  return (
    <>
      <button
        type="button"
        onClick={toggle}
        disabled={busy}
        aria-pressed={active}
        aria-label={label}
        title={label}
        className={cn(
          "inline-flex shrink-0 items-center justify-center gap-2 rounded-full transition disabled:cursor-wait",
          withLabel
            ? "min-h-11 px-5 py-2.5 text-sm font-bold"
            : "h-10 w-10",
          active
            ? "bg-[var(--corail-soft)] text-[var(--corail)]"
            : "bg-[var(--figue-soft)] text-[var(--olive-muted)] hover:text-[var(--corail)]",
          className,
        )}
      >
        <Heart size={18} fill={active ? "currentColor" : "none"} />
        {withLabel && (active ? "Dans mes favoris" : "Ajouter aux favoris")}
      </button>
      {toast && <Toast message={toast.message} variant={toast.variant} />}
    </>
  )
}
