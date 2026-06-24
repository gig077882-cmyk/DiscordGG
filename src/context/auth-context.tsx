import { createContext, useContext, useMemo, useState, useCallback, useEffect, type ReactNode } from 'react'
import { api, getToken, setToken as setStorageToken, removeToken } from '@/lib/api'

interface User {
  id: string
  email: string
  username: string
  avatar?: string
}

interface AuthState {
  isAuthenticated: boolean
  user: User | null
}

interface AuthContextValue extends AuthState {
  login: (email: string, password: string) => Promise<void>
  register: (data: { email: string; username: string; password: string }) => Promise<void>
  logout: () => void
  setUser?: (user: User) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<AuthState>(() => {
    const token = getToken()
    const saved = typeof window !== 'undefined' ? localStorage.getItem('discordgg_user') : null
    return { isAuthenticated: !!token, user: saved ? (JSON.parse(saved) as User) : null }
  })

  const setSession = useCallback((token: string, user: User) => {
    setStorageToken(token)
    localStorage.setItem('discordgg_user', JSON.stringify(user))
    setAuth({ isAuthenticated: true, user })
  }, [])

  const setUser = useCallback((user: User) => {
    localStorage.setItem('discordgg_user', JSON.stringify(user))
    setAuth((prev) => ({ ...prev, user }))
  }, [])

  const login = useCallback(
    async (email: string, password: string) => {
      const data = await api('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
      setSession(data.token, data.user)
    },
    [setSession]
  )

  const register = useCallback(
    async (input: { email: string; username: string; password: string }) => {
      const data = await api('/auth/register', {
        method: 'POST',
        body: JSON.stringify(input),
      })
      setSession(data.token, data.user)
    },
    [setSession]
  )

  const logout = useCallback(() => {
    removeToken()
    localStorage.removeItem('discordgg_user')
    setAuth({ isAuthenticated: false, user: null })
  }, [])

  useEffect(() => {
    if (auth.isAuthenticated) {
      window.dispatchEvent(new Event('auth-change'))
    }
  }, [auth.isAuthenticated])

  const value = useMemo(
    () => ({
      ...auth,
      login,
      register,
      logout,
      setUser,
    }),
    [auth, login, register, logout, setUser]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
