import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import FullScreenLoader from './FullScreenLoader'

/**
 * Wrap any page element with <ProtectedRoute roles={['super_admin']]}>.
 * - Not logged in -> bounce to /login, remembering where they were headed.
 * - Logged in but wrong role -> bounce to their own role's home.
 * - Logged in but no admin doc at all -> bounce to /login with an error
 *   (handled by AuthContext's profileError, surfaced on the Login page).
 */
export default function ProtectedRoute({ roles, children }) {
  const { user, role, loading, profileError } = useAuth()
  const location = useLocation()

  if (loading) return <FullScreenLoader label="Checking your session…" />

  if (!user || profileError) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (roles && !roles.includes(role)) {
    return <Navigate to="/login" replace />
  }

  return children
}
