import { useEffect, useState } from "react"
import { getInitials } from "../../utils/helpers"

const sizes = {
  sm: "h-9 w-9 text-xs",
  md: "h-11 w-11 text-sm",
  lg: "h-16 w-16 text-lg",
  xl: "h-28 w-28 text-3xl",
}

export default function Avatar({ name, src, size = "md" }) {
  const [failed, setFailed] = useState(false)

  // Nouvelle photo : on retente l'affichage.
  useEffect(() => setFailed(false), [src])

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name ? `Photo de ${name}` : "Photo de profil"}
        className={`${sizes[size]} shrink-0 rounded-full object-cover`}
        onError={() => setFailed(true)}
      />
    )
  }

  return (
    <div
      className={`${sizes[size]} grid shrink-0 place-items-center rounded-full bg-[var(--corail-soft)] font-bold text-[var(--corail-hover)]`}
    >
      {getInitials(name)}
    </div>
  )
}
