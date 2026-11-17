import { useEffect, useState } from "react"

const sizes = {
  sm: "h-12 w-12 text-sm rounded-2xl",
  md: "h-16 w-16 text-lg rounded-[var(--r-md)]",
  lg: "h-20 w-20 text-xl rounded-[var(--r-md)]",
}

// Logo de l'entreprise, ou ses initiales si aucun logo n'est disponible.
export default function CompanyLogo({ company, size = "md" }) {
  const name =
    company?.companyProfile?.companyName || company?.fullName || "Entreprise"
  const src = company?.logoUrl
  const [failed, setFailed] = useState(false)

  useEffect(() => setFailed(false), [src])

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={`Logo ${name}`}
        className={`${sizes[size]} shrink-0 border border-[var(--border)] bg-white object-contain p-1.5`}
        onError={() => setFailed(true)}
      />
    )
  }

  return (
    <div
      className={`${sizes[size]} grid shrink-0 place-items-center bg-[var(--figue)] font-title font-extrabold text-[var(--papier)]`}
    >
      {name.slice(0, 2).toUpperCase()}
    </div>
  )
}
