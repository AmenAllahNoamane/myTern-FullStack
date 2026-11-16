import { cn } from "../../utils/helpers"

export default function Card({ children, className = "", hover = false }) {
  return (
    <div
      className={cn(
        "surface rounded-[var(--r-lg)] p-5 md:p-6",
        hover && "card-hover",
        className,
      )}
    >
      {children}
    </div>
  )
}
