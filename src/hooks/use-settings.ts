import { useState, useEffect, useCallback } from 'react'
import { api } from '@/lib/api'

const defaultSettings: Record<string, unknown> = {
  desktopNotifications: true,
  messageNotifications: true,
  friendRequestNotifications: true,
  callNotifications: true,
  sounds: true,
  theme: 'dark',
  messageDisplay: 'cozy',
  emojiReactions: true,
  fontSize: 16,
  compactMode: false,
  reducedMotion: false,
  highContrast: false,
  stickyKeys: false,
  noiseSuppression: true,
  echoCancellation: true,
  autoGainControl: true,
  inputMode: 'voice_activity',
  inputVolume: 100,
  outputVolume: 100,
  inputDevice: 'default',
  outputDevice: 'default',
  videoDevice: 'default',
  screenShareResolution: '1080p',
  screenShareFps: 30,
  pttKey: 'Ctrl',
  hardwareAcceleration: true,
  developerMode: false,
  showDmFromServerMembers: true,
  showActivityStatus: true,
}

export function useSettings() {
  const [settings, setSettings] = useState<Record<string, unknown>>(() => {
    if (typeof window === 'undefined') return defaultSettings
    const saved = localStorage.getItem('discordgg_settings')
    return saved ? { ...defaultSettings, ...JSON.parse(saved) } : defaultSettings
  })
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let cancelled = false
    api('/settings')
      .then((data: Record<string, unknown>) => {
        if (cancelled) return
        setSettings((prev) => {
          const merged = { ...defaultSettings, ...prev, ...data }
          localStorage.setItem('discordgg_settings', JSON.stringify(merged))
          return merged
        })
        setLoaded(true)
      })
      .catch(() => setLoaded(true))
    return () => {
      cancelled = true
    }
  }, [])

  const updateSettings = useCallback((updates: Record<string, unknown>) => {
    setSettings((prev) => {
      const next = { ...prev, ...updates }
      localStorage.setItem('discordgg_settings', JSON.stringify(next))
      return next
    })
    api('/settings', { method: 'PATCH', body: JSON.stringify(updates) }).catch(console.error)
  }, [])

  const setSetting = useCallback(
    (key: string, value: unknown) => {
      updateSettings({ [key]: value })
    },
    [updateSettings]
  )

  return { settings, loaded, updateSettings, setSetting }
}
