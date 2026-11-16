import { getInitials } from "../../utils/helpers"

export default function Avatar({ name, size = "md" }) {
  const sizes = {
    sm: "h-9 w-9 text-xs",
    md: "h-11 w-11 text-sm",
    lg: "h-16 w-16 text-lg",
  }
  return (
    <div
      className={`${sizes[size]} grid shrink-0 place-items-center rounded-full bg-[var(--corail-soft)] font-bold text-[var(--corail-hover)]`}
    >
      {getInitials(name)}
    </div>
  )
}
