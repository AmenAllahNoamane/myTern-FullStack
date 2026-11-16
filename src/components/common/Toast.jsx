import { CheckCircle2 } from "lucide-react"

export default function Toast({ message }) {
  if (!message) return null
  return (
    <div className="fixed bottom-5 right-5 z-[60] flex items-center gap-3 rounded-2xl bg-[var(--figue)] px-5 py-4 text-sm font-bold text-[var(--papier)] shadow-[var(--shadow-lift)]">
      <CheckCircle2 size={18} />
      {message}
    </div>
  )
}
