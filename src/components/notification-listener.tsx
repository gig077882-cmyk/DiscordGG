import { useEffect } from 'react'
import { connectSocket } from '@/lib/api'
import { useSettings } from '@/hooks/use-settings'
import { requestNotificationPermission } from '@/hooks/use-notifications'
import { playNotificationSound } from '@/lib/sound'

export function NotificationListener() {
  const { settings } = useSettings()

  useEffect(() => {
    if (settings.desktopNotifications) {
      requestNotificationPermission()
    }
  }, [settings.desktopNotifications])

  useEffect(() => {
    const socket = connectSocket()
    const onNotification = (notif: { type: string; payload: Record<string, unknown> }) => {
      if (!settings.messageNotifications) return
      if (settings.sounds) {
        playNotificationSound(true)
      }
      if (settings.desktopNotifications && 'Notification' in window && Notification.permission === 'granted') {
        const title = notif.type === 'dm_message' ? 'New direct message' : 'New message'
        const message = (notif.payload.message as { author?: { username?: string }; content?: string }) ?? {}
        new Notification(title, {
          body: `${message.author?.username ?? 'Someone'}: ${message.content ?? ''}`,
          icon: '/favicon.svg',
        })
      }
    }
    socket.on('notification', onNotification)
    return () => {
      socket.off('notification', onNotification)
    }
  }, [settings])

  return null
}
