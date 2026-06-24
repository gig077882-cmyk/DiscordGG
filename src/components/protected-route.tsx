import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/auth-context'

interface ProtectedRouteProps {
  children: React.ReactNode
  requireGuest?: boolean
}

export function ProtectedRoute({ children, requireGuest }: ProtectedRouteProps) {
  const { isAuthenticated } = useAuth()
  const location = useLocation()

  if (requireGuest && isAuthenticated) {
    return <Navigate to="/" replace state={{ from: location }} />
  }

  if (!requireGuest && !isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <>{children}</>
}
