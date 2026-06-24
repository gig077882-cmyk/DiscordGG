import { useCallback, useSyncExternalStore } from 'react'

interface Toast {
  id: string
  message: string
}

const listeners = new Set<() => void>()
let toasts: Toast[] = []

function notify() {
  listeners.forEach((l) => l())
}

function addToast(message: string) {
  const id = `toast-${Date.now()}-${Math.random()}`
  toasts = [...toasts, { id, message }]
  notify()
  setTimeout(() => {
    toasts = toasts.filter((t) => t.id !== id)
    notify()
  }, 3000)
}

export function useToast() {
  const toastList = useSyncExternalStore(
    (cb) => {
      listeners.add(cb)
      return () => listeners.delete(cb)
    },
    () => toasts
  )

  const toast = useCallback((message: string) => {
    addToast(message)
  }, [])

  return { toast, toasts: toastList }
}
