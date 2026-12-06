import { createContext, useCallback, useEffect, useMemo, useState } from "react"
import { getUnreadCount } from "../services/notificationService"

export const NotificationsContext = createContext(null)

const POLL_INTERVAL = 30 * 1000

// Compteur de notifications non lues, partagé par la cloche et la page.
export function NotificationsProvider({ children }) {
  const [unreadCount, setUnreadCount] = useState(0)

  const refresh = useCallback(async () => {
    try {
      setUnreadCount(await getUnreadCount())
    } catch {
      // Compteur indisponible : la dernière valeur connue reste affichée.
    }
  }, [])

  useEffect(() => {
    refresh()
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") refresh()
    }, POLL_INTERVAL)
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh()
    }
    document.addEventListener("visibilitychange", onVisible)
    return () => {
      clearInterval(timer)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [refresh])

  const value = useMemo(
    () => ({ unreadCount, setUnreadCount, refresh }),
    [unreadCount, refresh],
  )

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  )
}
