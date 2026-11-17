import { cn } from "../../utils/helpers"

const variants = {
  primary: "bg-[var(--figue-soft)] text-[var(--figue)]",
  secondary: "bg-[var(--corail-soft)] text-[var(--corail-hover)]",
  ai: "badge-ai",
  neutral: "badge-neutral",
  success: "bg-[var(--success-soft)] text-[var(--success)]",
}

export default function Badge({
  children,
  variant = "primary",
  className = "",
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-3 py-1 text-xs font-bold",
        variants[variant],
        className,
      )}
    >
      {children}
    </span>
  )
}
