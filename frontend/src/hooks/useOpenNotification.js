import { useCallback } from "react"
import { useNavigate } from "react-router"
import { markNotificationAsRead } from "../services/notificationService"
import { safeInternalLink } from "../utils/notifications"
import useNotifications from "./useNotifications"

// Marque la notification comme lue puis ouvre l'élément concerné.
export default function useOpenNotification(onRead) {
  const navigate = useNavigate()
  const { setUnreadCount } = useNotifications()

  return useCallback(
    async (notification) => {
      if (!notification.readAt) {
        try {
          const response = await markNotificationAsRead(notification._id)
          setUnreadCount(response.unreadCount)
          onRead?.(response.notification)
        } catch {
          // La navigation reste possible même si le marquage échoue.
        }
      }
      const link = safeInternalLink(notification.link)
      if (link) navigate(link)
    },
    [navigate, onRead, setUnreadCount],
  )
}
