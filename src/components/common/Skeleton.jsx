export default function Skeleton({ className = "h-32" }) {
  return (
    <div
      className={`skeleton rounded-[var(--r-lg)] ${className}`}
      aria-label="Chargement"
    />
  )
}
