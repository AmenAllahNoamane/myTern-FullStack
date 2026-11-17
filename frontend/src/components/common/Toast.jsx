import { AlertCircle, CheckCircle2 } from "lucide-react"

const variants = {
  success: { className: "bg-[var(--success)]", Icon: CheckCircle2 },
  error: { className: "bg-[var(--danger)]", Icon: AlertCircle },
}

export default function Toast({ message, variant = "success" }) {
  if (!message) return null
  const { className, Icon } = variants[variant] || variants.success
  return (
    <div
      role="status"
      className={`fixed bottom-5 right-5 z-[60] flex items-center gap-3 rounded-2xl px-5 py-4 text-sm font-bold text-white shadow-[var(--shadow-lift)] ${className}`}
    >
      <Icon size={18} />
      {message}
    </div>
  )
}
