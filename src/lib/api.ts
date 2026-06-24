import { io, Socket } from 'socket.io-client'

export const API_URL = import.meta.env.VITE_API_URL || (import.meta.env.PROD ? '' : 'http://localhost:3000')

export function getToken() {
  return localStorage.getItem('discordgg_token')
}

export function setToken(token: string) {
  localStorage.setItem('discordgg_token', token)
}

export function removeToken() {
  localStorage.removeItem('discordgg_token')
}

export async function api(path: string, options: RequestInit = {}) {
  const token = getToken()
  const isFormData = options.body instanceof FormData
  const res = await fetch(`${API_URL}/api${path}`, {
    ...options,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }))
    throw new Error(err.error || 'Request failed')
  }

  return res.json()
}

let socket: Socket | null = null

export function getSocket(): Socket {
  if (!socket) {
    socket = io(API_URL, {
      auth: { token: getToken() },
      autoConnect: false,
    })
  }
  return socket
}

export function connectSocket() {
  const s = getSocket()
  if (!s.connected) s.connect()
  return s
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect()
    socket = null
  }
}
