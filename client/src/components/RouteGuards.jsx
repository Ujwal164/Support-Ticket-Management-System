import { Navigate, useLocation } from 'react-router'
import { useAuth } from '../context/auth-context'

// Where a user lands after signing in.
function homePath() {
  return '/tickets'
}

// Signed-out visitors go to /login. The page they asked for is saved in `state.from`
// so they come back to it (filters included) after signing in.
export function RequireAuth({ children }) {
  const { user } = useAuth()
  const location = useLocation()
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  return children
}

// /login and /register are only for signed-out visitors.
export function GuestOnly({ children }) {
  const { user } = useAuth()
  const location = useLocation()
  if (user) return <Navigate to={location.state?.from ?? homePath()} replace />
  return children
}

export function HomeRedirect() {
  const { user } = useAuth()
  return <Navigate to={user ? homePath() : '/login'} replace />
}
