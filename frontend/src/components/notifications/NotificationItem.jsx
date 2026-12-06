import { BriefcaseBusiness, FileCheck2, Inbox } from "lucide-react"
import { cn } from "../../utils/helpers"
import { timeAgo } from "../../utils/notifications"

const icons = {
  application_status: FileCheck2,
  new_offer: BriefcaseBusiness,
  new_application: Inbox,
}

// Une notification : icône, titre, message, date relative, pastille non lue.
export default function NotificationItem({ notification, onOpen, compact = false }) {
  const Icon = icons[notification.type] || Inbox
  const unread = !notification.readAt

  return (
    <button
      type="button"
      onClick={() => onOpen(notification)}
      className={cn(
        "flex w-full items-start gap-3 rounded-2xl text-left transition hover:bg-[var(--figue-soft)]",
        compact ? "p-3" : "p-4",
        unread && "bg-[var(--corail-soft)]/50",
      )}
    >
      <span
        className={cn(
          "grid h-10 w-10 shrink-0 place-items-center rounded-xl",
          unread
            ? "bg-[var(--corail)] text-white"
            : "bg-[var(--figue-soft)] text-[var(--figue)]",
        )}
      >
        <Icon size={18} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-2">
          <strong className={cn("text-sm", !unread && "font-semibold")}>
            {notification.title}
          </strong>
          {unread && (
            <span
              className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--corail)]"
              aria-label="Non lue"
            />
          )}
        </span>
        <span
          className={cn(
            "block text-sm text-[var(--olive-muted)]",
            compact && "line-clamp-2",
          )}
        >
          {notification.message}
        </span>
        <span className="mt-1 block text-xs text-[var(--olive-muted)]">
          {timeAgo(notification.createdAt)}
        </span>
      </span>
    </button>
  )
}
