import { Navigate, useLocation } from 'react-router'
import { homePath, useAuth } from '../context/auth-context'

// Signed-out visitors go to /login. The page they asked for is saved in `state.from`
// so they come back to it (filters included) after signing in.
export function RequireAuth({ children }) {
  const { user } = useAuth()
  const location = useLocation()
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  return children
}

// Pages for one role only: /admin for admins, /tickets (own tickets) for users.
// This is for navigation only; the server checks the role on every request.
export function RequireRole({ role, children }) {
  const { user } = useAuth()
  if (user.role !== role) return <Navigate to={homePath(user)} replace />
  return children
}

// /login and /register are only for signed-out visitors.
export function GuestOnly({ children }) {
  const { user } = useAuth()
  const location = useLocation()
  if (user) return <Navigate to={location.state?.from ?? homePath(user)} replace />
  return children
}

export function HomeRedirect() {
  const { user } = useAuth()
  return <Navigate to={user ? homePath(user) : '/login'} replace />
}
