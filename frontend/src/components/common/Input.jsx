import { useId } from "react"
import { AlertCircle, CheckCircle2 } from "lucide-react"
import { cn } from "../../utils/helpers"

/**
 * Champ de formulaire.
 * - `error` : message affiché sous le champ (icône + couleur « Erreur » de la charte)
 * - `hint`  : aide affichée tant qu'il n'y a pas d'erreur
 * - `valid` : coche verte quand la saisie est correcte
 */
export default function Input({
  label,
  error,
  hint,
  valid = false,
  icon: Icon,
  className = "",
  id,
  ...props
}) {
  const autoId = useId()
  const inputId = id || autoId
  const messageId = `${inputId}-message`
  const message = error || hint

  return (
    <div
      className={cn(
        "grid gap-2 text-sm font-semibold text-[var(--encre)]",
        className,
      )}
    >
      {label && <label htmlFor={inputId}>{label}</label>}
      <span className="relative">
        {Icon && (
          <Icon
            size={18}
            className={cn(
              "pointer-events-none absolute left-4 top-1/2 -translate-y-1/2",
              error ? "text-[#a32121]" : "text-[var(--olive-muted)]",
            )}
          />
        )}
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          className={cn(
            "h-12 w-full rounded-[var(--r-sm)] border bg-[var(--papier)] px-4 font-normal outline-none transition placeholder:text-[var(--olive-muted)]/60",
            Icon && "pl-11",
            (error || valid) && "pr-11",
            error
              ? "border-[#a32121] bg-[#fdf3f3] focus:ring-4 focus:ring-[#a32121]/15"
              : "border-[var(--border)] focus:border-[var(--figue)] focus:ring-4 focus:ring-[var(--figue-soft)]",
          )}
          {...props}
        />
        {error ? (
          <AlertCircle
            size={18}
            className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#a32121]"
          />
        ) : (
          valid && (
            <CheckCircle2
              size={18}
              className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[var(--success)]"
            />
          )
        )}
      </span>
      {message && (
        <span
          id={messageId}
          role={error ? "alert" : undefined}
          className={cn(
            "flex items-start gap-1.5 text-xs font-medium",
            error ? "text-[#a32121]" : "text-[var(--olive-muted)]",
          )}
        >
          {error && <AlertCircle size={14} className="mt-px shrink-0" />}
          {message}
        </span>
      )}
    </div>
  )
}
