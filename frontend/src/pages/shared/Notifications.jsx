import { useCallback, useEffect, useState } from "react"
import { CheckCheck } from "lucide-react"
import {
  getNotifications,
  markAllNotificationsAsRead,
} from "../../services/notificationService"
import useNotifications from "../../hooks/useNotifications"
import useOpenNotification from "../../hooks/useOpenNotification"
import PageHeader from "../../components/common/PageHeader"
import Button from "../../components/common/Button"
import Card from "../../components/common/Card"
import Skeleton from "../../components/common/Skeleton"
import EmptyState from "../../components/common/EmptyState"
import Toast from "../../components/common/Toast"
import NotificationItem from "../../components/notifications/NotificationItem"

const PAGE_SIZE = 20

const filters = [
  ["all", "Toutes"],
  ["unread", "Non lues"],
]

// Liste complète des notifications (étudiant et entreprise).
export default function Notifications() {
  const { unreadCount, setUnreadCount } = useNotifications()
  const [filter, setFilter] = useState("all")
  const [items, setItems] = useState([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState("")
  const [markingAll, setMarkingAll] = useState(false)
  const [toast, setToast] = useState(null)

  const load = useCallback(
    async (nextPage, append) => {
      append ? setLoadingMore(true) : setLoading(true)
      setError("")
      try {
        const response = await getNotifications({
          page: nextPage,
          limit: PAGE_SIZE,
          unread: filter === "unread",
        })
        setItems((current) =>
          append ? [...current, ...response.notifications] : response.notifications,
        )
        setPage(response.pagination.currentPage)
        setTotalPages(response.pagination.totalPages || 1)
        setUnreadCount(response.unreadCount)
      } catch (err) {
        setError(err.message)
      } finally {
        append ? setLoadingMore(false) : setLoading(false)
      }
    },
    [filter, setUnreadCount],
  )

  useEffect(() => {
    load(1, false)
  }, [load])

  const replaceItem = useCallback(
    (updated) =>
      setItems((current) =>
        current.map((item) => (item._id === updated._id ? updated : item)),
      ),
    [],
  )

  const openNotification = useOpenNotification(replaceItem)

  const markAll = async () => {
    setMarkingAll(true)
    try {
      const response = await markAllNotificationsAsRead()
      const now = new Date().toISOString()
      setItems((current) =>
        filter === "unread"
          ? []
          : current.map((item) => ({ ...item, readAt: item.readAt || now })),
      )
      setUnreadCount(0)
      setToast({ message: response.message, variant: "success" })
    } catch (err) {
      setToast({ message: err.message, variant: "error" })
    } finally {
      setMarkingAll(false)
      setTimeout(() => setToast(null), 2500)
    }
  }

  return (
    <div className="page-shell page-content max-w-4xl">
      <PageHeader
        eyebrow="Restez informé"
        title="Notifications"
        description="Nouvelles offres, candidatures et changements de statut : tout ce qui vous concerne, au même endroit."
        action={
          unreadCount > 0 && (
            <Button
              variant="soft"
              icon={CheckCheck}
              loading={markingAll}
              onClick={markAll}
            >
              Tout marquer comme lu
            </Button>
          )
        }
      />

      <div className="mb-6 flex gap-2">
        {filters.map(([value, label]) => (
          <Button
            key={value}
            variant={filter === value ? "primary" : "soft"}
            onClick={() => setFilter(value)}
          >
            {label}
            {value === "unread" && unreadCount > 0 && ` (${unreadCount})`}
          </Button>
        ))}
      </div>

      {error && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[var(--corail-soft)] p-4 text-[var(--danger)]">
          {error}
          <Button variant="soft" onClick={() => load(1, false)}>
            Réessayer
          </Button>
        </div>
      )}

      {loading ? (
        <div className="grid gap-3">
          {[1, 2, 3, 4].map((item) => (
            <Skeleton key={item} className="h-20" />
          ))}
        </div>
      ) : items.length ? (
        <Card className="grid gap-1 p-2 md:p-3">
          {items.map((notification) => (
            <NotificationItem
              key={notification._id}
              notification={notification}
              onOpen={openNotification}
            />
          ))}
        </Card>
      ) : (
        !error && (
          <EmptyState
            title={
              filter === "unread"
                ? "Vous êtes à jour"
                : "Aucune notification pour le moment"
            }
            text={
              filter === "unread"
                ? "Toutes vos notifications ont été lues."
                : "Vous serez prévenu ici dès qu'il se passe quelque chose."
            }
          />
        )
      )}

      {!loading && page < totalPages && (
        <div className="mt-6 flex justify-center">
          <Button
            variant="soft"
            loading={loadingMore}
            onClick={() => load(page + 1, true)}
          >
            Charger plus
          </Button>
        </div>
      )}
      {toast && <Toast message={toast.message} variant={toast.variant} />}
    </div>
  )
}
