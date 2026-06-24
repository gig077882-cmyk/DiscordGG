import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { useEffect } from 'react'
import { AuthProvider } from '@/context/auth-context'
import { CallProvider } from '@/context/call-context'
import { ProtectedRoute } from '@/components/protected-route'
import { Toaster } from '@/components/toaster'
import { CallOverlay } from '@/components/call-overlay'
import { NotificationListener } from '@/components/notification-listener'
import { useSettings } from '@/hooks/use-settings'
import LoginPage from '@/pages/login'
import RegisterPage from '@/pages/register'
import VerifyEmailPage from '@/pages/verify-email'
import MainChatPage from '@/pages/main-chat'
import FriendsPage from '@/pages/friends'
import SettingsPage from '@/pages/settings'

function SettingsApplier() {
  const { settings } = useSettings()
  useEffect(() => {
    document.documentElement.style.fontSize = `${(settings.fontSize as number) || 16}px`
    document.body.classList.toggle('compact-mode', !!settings.compactMode)
  }, [settings.fontSize, settings.compactMode])
  return null
}

const router = createBrowserRouter([
  {
    path: '/',
    element: (
      <ProtectedRoute>
        <MainChatPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/friends',
    element: (
      <ProtectedRoute>
        <FriendsPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/settings',
    element: (
      <ProtectedRoute>
        <SettingsPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/login',
    element: (
      <ProtectedRoute requireGuest>
        <LoginPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/register',
    element: (
      <ProtectedRoute requireGuest>
        <RegisterPage />
      </ProtectedRoute>
    ),
  },
  {
    path: '/verify-email',
    element: (
      <ProtectedRoute requireGuest>
        <VerifyEmailPage />
      </ProtectedRoute>
    ),
  },
])

export default function App() {
  return (
    <AuthProvider>
      <CallProvider>
        <SettingsApplier />
        <RouterProvider router={router} />
        <Toaster />
        <CallOverlay />
        <NotificationListener />
      </CallProvider>
    </AuthProvider>
  )
}
