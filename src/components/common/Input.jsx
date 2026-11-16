import { cn } from "../../utils/helpers"

export default function Input({
  label,
  error,
  icon: Icon,
  className = "",
  ...props
}) {
  return (
    <label
      className={cn(
        "grid gap-2 text-sm font-semibold text-[var(--encre)]",
        className,
      )}
    >
      {label}
      <span className="relative">
        {Icon && (
          <Icon
            size={18}
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[var(--olive-muted)]"
          />
        )}
        <input
          className={cn(
            "h-12 w-full rounded-[var(--r-sm)] border bg-[var(--papier)] px-4 outline-none transition placeholder:text-[var(--olive-muted)]/60 focus:border-[var(--figue)] focus:ring-4 focus:ring-[var(--figue-soft)]",
            Icon && "pl-11",
            error ? "border-[var(--danger)]" : "border-[var(--border)]",
          )}
          {...props}
        />
      </span>
      {error && (
        <span className="text-xs font-medium text-[var(--danger)]">
          {error}
        </span>
      )}
    </label>
  )
}
