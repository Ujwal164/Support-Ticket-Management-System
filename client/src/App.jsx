import { Route, Routes } from 'react-router'
import { AppShell } from './components/AppShell'
import { GuestOnly, HomeRedirect, RequireAuth, RequireRole } from './components/RouteGuards'
import { useAuth } from './context/auth-context'
import { AdminDashboard } from './pages/AdminDashboard'
import { AuthPage } from './pages/AuthPage'
import { NotFound } from './pages/NotFound'
import { TicketDetail } from './pages/TicketDetail'
import { TicketList } from './pages/TicketList'
import './App.css'

export default function App() {
  const { loading } = useAuth()

  // Wait for /api/me before routing, or a refresh would flash the login page.
  if (loading)
    return (
      <div className="page-loader">
        <div className="spinner" />
      </div>
    )

  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      {/* `key` gives each form fresh state when switching between login and register. */}
      <Route
        path="/login"
        element={
          <GuestOnly>
            <AuthPage key="login" mode="login" />
          </GuestOnly>
        }
      />
      <Route
        path="/register"
        element={
          <GuestOnly>
            <AuthPage key="register" mode="register" />
          </GuestOnly>
        }
      />

      <Route
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      >
        <Route
          path="/tickets"
          element={
            <RequireRole role="user">
              <TicketList />
            </RequireRole>
          }
        />
        {/* Shared: the owner edits or deletes; an admin changes the status. */}
        <Route path="/tickets/:id" element={<TicketDetail />} />
        <Route
          path="/admin"
          element={
            <RequireRole role="admin">
              <AdminDashboard />
            </RequireRole>
          }
        />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
