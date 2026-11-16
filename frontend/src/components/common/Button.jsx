import { LoaderCircle } from "lucide-react"
import { cn } from "../../utils/helpers"

const variants = {
  primary:
    "bg-[var(--figue)] text-[var(--papier)] hover:bg-[var(--figue-hover)]",
  secondary: "bg-[var(--corail)] text-white hover:bg-[var(--corail-hover)]",
  soft: "bg-[var(--figue-soft)] text-[var(--figue)] hover:bg-[var(--border)]",
  ghost: "bg-transparent text-[var(--figue)] hover:bg-[var(--figue-soft)]",
  danger:
    "bg-[var(--corail-soft)] text-[var(--danger)] hover:bg-[var(--corail)] hover:text-white",
}

export default function Button({
  children,
  variant = "primary",
  className = "",
  loading = false,
  icon: Icon,
  ...props
}) {
  return (
    <button
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-60",
        variants[variant],
        className,
      )}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading ? (
        <LoaderCircle size={17} className="animate-spin" />
      ) : Icon ? (
        <Icon size={17} />
      ) : null}
      {children}
    </button>
  )
}
