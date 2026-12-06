import api from "../api/client"

export async function getNotifications({ page = 1, limit = 20, unread } = {}) {
  return api.get("/notifications", {
    page,
    limit,
    unread: unread ? "true" : "",
  })
}

export async function getUnreadCount() {
  const response = await api.get("/notifications/unread-count")
  return response.unreadCount
}

export async function markNotificationAsRead(id) {
  return api.patch(`/notifications/${id}/read`)
}

export async function markAllNotificationsAsRead() {
  return api.patch("/notifications/read-all")
}
