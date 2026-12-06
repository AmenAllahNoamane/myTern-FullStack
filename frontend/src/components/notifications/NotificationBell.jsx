import { useEffect, useRef, useState } from "react"
import { Bell, CheckCheck, LoaderCircle } from "lucide-react"
import { Link, useLocation } from "react-router"
import {
  getNotifications,
  markAllNotificationsAsRead,
} from "../../services/notificationService"
import useNotifications from "../../hooks/useNotifications"
import useOpenNotification from "../../hooks/useOpenNotification"
import NotificationItem from "./NotificationItem"
import { cn } from "../../utils/helpers"
import { formatBadgeCount } from "../../utils/notifications"

// Cloche avec compteur de non-lues et aperçu des dernières notifications.
export default function NotificationBell({ root, align = "right" }) {
  const { unreadCount, setUnreadCount } = useNotifications()
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")
  const [markingAll, setMarkingAll] = useState(false)
  const containerRef = useRef(null)
  const location = useLocation()

  const replaceItem = (updated) =>
    setItems((current) =>
      current.map((item) => (item._id === updated._id ? updated : item)),
    )

  const openNotification = useOpenNotification(replaceItem)

  useEffect(() => setOpen(false), [location.pathname])

  useEffect(() => {
    if (!open) return undefined
    let active = true
    setLoading(true)
    setError("")
    getNotifications({ limit: 6 })
      .then((response) => {
        if (!active) return
        setItems(response.notifications)
        setUnreadCount(response.unreadCount)
      })
      .catch((err) => active && setError(err.message))
      .finally(() => active && setLoading(false))

    const onPointer = (event) => {
      if (!containerRef.current?.contains(event.target)) setOpen(false)
    }
    const onKey = (event) => event.key === "Escape" && setOpen(false)
    document.addEventListener("mousedown", onPointer)
    document.addEventListener("keydown", onKey)
    return () => {
      active = false
      document.removeEventListener("mousedown", onPointer)
      document.removeEventListener("keydown", onKey)
    }
  }, [open, setUnreadCount])

  const markAll = async () => {
    setMarkingAll(true)
    try {
      await markAllNotificationsAsRead()
      const now = new Date().toISOString()
      setItems((current) =>
        current.map((item) => ({ ...item, readAt: item.readAt || now })),
      )
      setUnreadCount(0)
    } catch (err) {
      setError(err.message)
    } finally {
      setMarkingAll(false)
    }
  }

  const badge = formatBadgeCount(unreadCount)

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={
          unreadCount
            ? `Notifications : ${unreadCount} non lue${unreadCount > 1 ? "s" : ""}`
            : "Notifications"
        }
        className="relative grid h-11 w-11 place-items-center rounded-full text-[var(--figue)] transition hover:bg-[var(--figue-soft)]"
      >
        <Bell size={20} />
        {badge && (
          <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--corail)] px-1 text-[10px] font-extrabold text-white">
            {badge}
          </span>
        )}
      </button>

      {open && (
        <div
          className={cn(
            "surface absolute top-13 z-50 w-[min(92vw,380px)] rounded-[var(--r-lg)] p-3 shadow-[var(--shadow-lift)]",
            align === "left" ? "left-0" : "right-0",
          )}
        >
          <div className="mb-2 flex items-center justify-between gap-2 px-2 pt-1">
            <strong className="font-title text-base">Notifications</strong>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAll}
                disabled={markingAll}
                className="flex items-center gap-1 text-xs font-bold text-[var(--figue)] hover:underline disabled:opacity-60"
              >
                {markingAll ? (
                  <LoaderCircle size={14} className="animate-spin" />
                ) : (
                  <CheckCheck size={14} />
                )}
                Tout marquer comme lu
              </button>
            )}
          </div>

          <div className="max-h-[60vh] overflow-y-auto">
            {loading ? (
              <div className="grid place-items-center py-8 text-[var(--olive-muted)]">
                <LoaderCircle size={22} className="animate-spin" />
              </div>
            ) : error ? (
              <p className="m-2 rounded-xl bg-[var(--corail-soft)] p-3 text-sm text-[var(--danger)]">
                {error}
              </p>
            ) : items.length ? (
              <div className="grid gap-1">
                {items.map((notification) => (
                  <NotificationItem
                    key={notification._id}
                    notification={notification}
                    onOpen={openNotification}
                    compact
                  />
                ))}
              </div>
            ) : (
              <p className="py-8 text-center text-sm text-[var(--olive-muted)]">
                Aucune notification pour le moment.
              </p>
            )}
          </div>

          <Link
            to={`${root}/notifications`}
            className="mt-2 block rounded-xl bg-[var(--figue-soft)] py-2.5 text-center text-sm font-bold text-[var(--figue)] transition hover:bg-[var(--border)]"
          >
            Voir toutes les notifications
          </Link>
        </div>
      )}
    </div>
  )
}
