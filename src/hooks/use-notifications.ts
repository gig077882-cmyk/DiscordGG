import { useState, useEffect, useCallback } from 'react'
import { api, connectSocket } from '@/lib/api'

export interface Notification {
  id: string
  type: 'dm_message' | 'channel_message' | 'friend_request'
  payload: Record<string, unknown>
  read: boolean
  createdAt: string
}

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)

  const refresh = useCallback(async () => {
    try {
      const data = await api('/notifications')
      setNotifications(data)
      const countRes = await api('/notifications/unread-count')
      setUnreadCount(countRes.count)
    } catch (err) {
      console.error(err)
    }
  }, [])

  useEffect(() => {
    refresh()
    const socket = connectSocket()
    const onNotification = (notif: Notification) => {
      setNotifications((prev) => [notif, ...prev])
      setUnreadCount((prev) => prev + 1)
    }
    socket.on('notification', onNotification)
    return () => {
      socket.off('notification', onNotification)
    }
  }, [refresh])

  const markRead = useCallback(async (id: string) => {
    await api(`/notifications/${id}/read`, { method: 'PATCH' })
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)))
    setUnreadCount((prev) => Math.max(0, prev - 1))
  }, [])

  const markAllRead = useCallback(async () => {
    await api('/notifications/read-all', { method: 'PATCH' })
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
    setUnreadCount(0)
  }, [])

  const remove = useCallback(async (id: string) => {
    await api(`/notifications/${id}`, { method: 'DELETE' })
    setNotifications((prev) => prev.filter((n) => n.id !== id))
    setUnreadCount((prev) => Math.max(0, prev - 1))
  }, [])

  return { notifications, unreadCount, refresh, markRead, markAllRead, remove }
}

export function requestNotificationPermission() {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission()
  }
}
