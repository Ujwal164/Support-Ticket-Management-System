import { useEffect, useMemo, useState } from 'react'
import {
  Link,
  NavLink,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router'
import './App.css'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'

// App registers a function here; api() calls it when a signed-in request gets 401
// (session expired or server restarted), so the user is sent back to the login page.
let handleUnauthorized = () => {}

async function api(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  })
  if (response.status === 204) return null
  const body = await response.json().catch(() => null)
  // 401 from /api/me or the login form is normal (not signed in / wrong password), so skip those.
  if (response.status === 401 && path !== '/api/me' && !path.startsWith('/api/auth/')) {
    handleUnauthorized()
  }
  if (!response.ok) {
    const error = new Error(body?.error?.message || 'Request failed')
    error.fields = body?.error?.fields || {}
    error.status = response.status
    throw error
  }
  return body
}

const priorityLabels = { low: 'Low', medium: 'Medium', high: 'High' }
const statusLabels = { open: 'Open', in_progress: 'In Progress', resolved: 'Resolved' }

function Icon({ name, size = 18 }) {
  const paths = {
    ticket: (
      <>
        <path d="M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a3 3 0 0 0 0 6v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a3 3 0 0 0 0-6Z" />
        <path d="M13 5v2M13 11v2M13 17v1" />
      </>
    ),
    plus: (
      <>
        <path d="M12 5v14M5 12h14" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    logout: (
      <>
        <path d="M10 17l5-5-5-5M15 12H3" />
        <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
      </>
    ),
    user: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21a8 8 0 0 1 16 0" />
      </>
    ),
    inbox: (
      <>
        <path d="M4 4h16l2 10v4H2v-4Z" />
        <path d="M2 14h5l2 3h6l2-3h5" />
      </>
    ),
    chevron: <path d="m9 18 6-6-6-6" />,
    close: (
      <>
        <path d="M6 6l12 12M18 6 6 18" />
      </>
    ),
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  )
}

function Field({ label, error, ...props }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input {...props} aria-invalid={Boolean(error)} />
      {error && <small className="field-error">{error}</small>}
    </label>
  )
}

// Shown at /login (mode "login") and /register (mode "register").
function AuthScreen({ mode, notice, onAuth }) {
  const [values, setValues] = useState({ name: '', email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [toast, setToast] = useState(notice || '')
  const [busy, setBusy] = useState(false)
  const location = useLocation()

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    setToast('')
    try {
      const body =
        mode === 'register'
          ? await api('/api/auth/register', { method: 'POST', body: JSON.stringify(values) })
          : await api('/api/auth/login', {
              method: 'POST',
              body: JSON.stringify({ email: values.email, password: values.password }),
            })
      onAuth(body.user)
    } catch (error) {
      setErrors(error.fields)
      setToast(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-brand">
        <div className="brand-mark">
          <Icon name="ticket" size={24} />
        </div>
        <h1>Support desk</h1>
        <p>Fast answers, clear ownership, and every request in one place.</p>
        <div className="brand-lines">
          <span />
          <span />
          <span />
        </div>
      </section>
      <section className="auth-card-wrap">
        <form className="auth-card" onSubmit={submit}>
          <div className="auth-heading">
            <span className="eyebrow">{mode === 'login' ? 'Welcome back' : 'Create account'}</span>
            <h2>{mode === 'login' ? 'Sign in to your desk' : 'Join the support desk'}</h2>
          </div>
          {toast && (
            <div className="toast error" role="alert">
              {toast}
            </div>
          )}
          {mode === 'register' && (
            <Field
              label="Full name"
              name="name"
              value={values.name}
              error={errors.name}
              onChange={(e) => setValues({ ...values, name: e.target.value })}
              placeholder="Alex Morgan"
              required
            />
          )}
          <Field
            label="Email address"
            name="email"
            type="email"
            value={values.email}
            error={errors.email}
            onChange={(e) => setValues({ ...values, email: e.target.value })}
            placeholder="you@example.com"
            required
          />
          <Field
            label="Password"
            name="password"
            type="password"
            value={values.password}
            error={errors.password}
            onChange={(e) => setValues({ ...values, password: e.target.value })}
            placeholder="At least 8 characters"
            required
          />
          <button className="primary wide" type="submit" disabled={busy}>
            {busy ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
          <p className="auth-switch">
            {mode === 'login' ? 'New to the desk?' : 'Already have an account?'}
            {/* Real pages now: /login and /register. The location state (where the user was
                going) is passed along so they still end up there after signing in. */}
            <Link to={mode === 'login' ? '/register' : '/login'} state={location.state} replace>
              {mode === 'login' ? 'Create account' : 'Sign in'}
            </Link>
          </p>
        </form>
      </section>
    </main>
  )
}

function AppShell({ user, onLogout, children }) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" to="/tickets">
          <span className="brand-mark small">
            <Icon name="ticket" size={20} />
          </span>
          <span>Support desk</span>
        </Link>
        <nav>
          {/* NavLink adds the "active" class by itself when the URL matches. */}
          <NavLink
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
            to="/tickets"
          >
            <Icon name="inbox" />
            <span>Tickets</span>
          </NavLink>
        </nav>
        <div className="sidebar-user">
          <div className="avatar">{user.name?.charAt(0).toUpperCase()}</div>
          <div>
            <strong>{user.name}</strong>
            <span>{user.role}</span>
          </div>
          <button className="icon-button" onClick={onLogout} title="Sign out">
            <Icon name="logout" />
          </button>
        </div>
      </aside>
      <main className="main-area">{children}</main>
    </div>
  )
}

// One form for both actions: pass `ticket` to edit it, leave it out to create a new one.
function TicketModal({ ticket, onClose, onSaved }) {
  const isEdit = Boolean(ticket)
  const [values, setValues] = useState({
    title: ticket?.title ?? '',
    description: ticket?.description ?? '',
    priority: ticket?.priority ?? 'medium',
  })
  const [errors, setErrors] = useState({})
  const [toast, setToast] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    setToast('')
    try {
      const body = isEdit
        ? await api(`/api/tickets/${ticket.id}`, { method: 'PATCH', body: JSON.stringify(values) })
        : await api('/api/tickets', { method: 'POST', body: JSON.stringify(values) })
      onSaved(body.ticket)
    } catch (error) {
      setErrors(error.fields)
      setToast(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section className="modal" role="dialog" aria-modal="true" aria-labelledby="new-ticket-title">
        <header>
          <div>
            <span className="eyebrow">{isEdit ? `Ticket #${ticket.id}` : 'New request'}</span>
            <h2 id="new-ticket-title">{isEdit ? 'Edit ticket' : 'Create a ticket'}</h2>
          </div>
          <button className="icon-button" onClick={onClose}>
            <Icon name="close" />
          </button>
        </header>
        <form onSubmit={submit}>
          {toast && (
            <div className="toast error" role="alert">
              {toast}
            </div>
          )}
          <Field
            label="Subject"
            value={values.title}
            error={errors.title}
            onChange={(e) => setValues({ ...values, title: e.target.value })}
            placeholder="What needs help?"
            required
          />
          <label className="field">
            <span>Description</span>
            <textarea
              value={values.description}
              aria-invalid={Boolean(errors.description)}
              onChange={(e) => setValues({ ...values, description: e.target.value })}
              placeholder="Include the steps you took and what you expected."
              required
            />
            <small className="field-error">{errors.description}</small>
          </label>
          <label className="field">
            <span>Priority</span>
            <select
              value={values.priority}
              onChange={(e) => setValues({ ...values, priority: e.target.value })}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
          <div className="modal-actions">
            <button type="button" className="secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="primary" disabled={busy}>
              {isEdit
                ? busy
                  ? 'Saving...'
                  : 'Save changes'
                : busy
                  ? 'Creating...'
                  : 'Create ticket'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

function Dashboard({ user }) {
  const navigate = useNavigate()
  // Filters live in the URL (?status=open&search=printer), so refresh and Back keep them.
  const [searchParams, setSearchParams] = useSearchParams()
  const status = searchParams.get('status') || ''
  const priority = searchParams.get('priority') || ''
  const search = searchParams.get('search') || ''

  const [tickets, setTickets] = useState([])
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0 })
  const [searchDraft, setSearchDraft] = useState(search)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modal, setModal] = useState(false)

  // Set or remove one filter in the URL; keeps the others as they are.
  function setFilter(key, value) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )
  }

  async function load() {
    setLoading(true)
    setError('')
    try {
      const params = new URLSearchParams({ page: '1', limit: '10' })
      if (status) params.set('status', status)
      if (priority) params.set('priority', priority)
      if (search) params.set('search', search)
      const body = await api(`/api/tickets?${params}`)
      setTickets(body.tickets)
      setPagination(body.pagination)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [status, priority, search])
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchDraft !== search) setFilter('search', searchDraft)
    }, 300)
    return () => clearTimeout(timer)
  }, [searchDraft])

  const openCount = useMemo(
    () => tickets.filter((ticket) => ticket.status === 'open').length,
    [tickets],
  )

  return (
    <>
      <header className="topbar">
        <div>
          <span className="eyebrow">Overview</span>
          <h1>Tickets</h1>
        </div>
        <button className="primary" onClick={() => setModal(true)}>
          <Icon name="plus" /> New ticket
        </button>
      </header>
      <section className="stats">
        <article>
          <span>All tickets</span>
          <strong>{pagination.total}</strong>
        </article>
        <article>
          <span>Open on this page</span>
          <strong>{openCount}</strong>
        </article>
        <article>
          <span>Your role</span>
          <strong className="capitalize">{user.role}</strong>
        </article>
      </section>
      <section className="ticket-panel">
        <div className="filters">
          <label className="search-box">
            <Icon name="search" />
            <input
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              placeholder="Search tickets..."
            />
          </label>
          <select
            value={status}
            onChange={(e) => setFilter('status', e.target.value)}
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {Object.entries(statusLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <select
            value={priority}
            onChange={(e) => setFilter('priority', e.target.value)}
            aria-label="Filter by priority"
          >
            <option value="">All priorities</option>
            {Object.entries(priorityLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        {loading ? (
          <div className="data-state">
            <div className="spinner" />
            <p>Loading tickets...</p>
          </div>
        ) : error ? (
          <div className="data-state">
            <h3>Could not load tickets</h3>
            <p>{error}</p>
            <button className="secondary" onClick={load}>
              Try again
            </button>
          </div>
        ) : tickets.length === 0 ? (
          <div className="data-state">
            <span className="empty-icon">
              <Icon name="ticket" size={28} />
            </span>
            <h3>
              {search || status || priority ? 'No tickets match these filters' : 'No tickets yet'}
            </h3>
            <p>
              {search || status || priority
                ? 'Try removing a filter.'
                : 'Create the first support request.'}
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Ticket</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Created</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {tickets.map((ticket) => (
                  <tr key={ticket.id} onClick={() => navigate(`/tickets/${ticket.id}`)}>
                    <td>
                      <strong>
                        #{ticket.id} {ticket.title}
                      </strong>
                      <span>{ticket.creator_name}</span>
                    </td>
                    <td>
                      <span className={`badge status-${ticket.status}`}>
                        {statusLabels[ticket.status]}
                      </span>
                    </td>
                    <td>
                      <span className={`badge priority-${ticket.priority}`}>
                        {priorityLabels[ticket.priority]}
                      </span>
                    </td>
                    <td>{new Date(ticket.created_at).toLocaleDateString()}</td>
                    <td>
                      <Icon name="chevron" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {modal && (
        <TicketModal
          onClose={() => setModal(false)}
          onSaved={(ticket) => {
            setModal(false)
            navigate(`/tickets/${ticket.id}`)
          }}
        />
      )}
    </>
  )
}

function TicketDetail({ user }) {
  const { id } = useParams() // from the route /tickets/:id
  const navigate = useNavigate()
  const [ticket, setTicket] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(false)

  async function load() {
    setLoading(true)
    setError('')
    try {
      setTicket((await api(`/api/tickets/${id}`)).ticket)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
    load()
  }, [id])

  async function updateStatus(status) {
    setBusy(true)
    setToast('')
    try {
      const body = await api(`/api/tickets/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      // Merge: the PATCH response has no creator_name, so keep the one we already have.
      setTicket((current) => ({ ...current, ...body.ticket }))
      setToast('Ticket status updated')
    } catch (requestError) {
      setToast(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  async function removeTicket() {
    if (!window.confirm('Delete this ticket?')) return
    setBusy(true)
    try {
      await api(`/api/tickets/${id}`, { method: 'DELETE' })
      navigate('/tickets')
    } catch (requestError) {
      setToast(requestError.message)
      setBusy(false)
    }
  }

  return (
    <>
      <header className="detail-topbar">
        <Link className="back-button" to="/tickets">
          ← Back to tickets
        </Link>
      </header>
      {loading ? (
        <div className="data-state">
          <div className="spinner" />
          <p>Loading ticket...</p>
        </div>
      ) : error ? (
        <div className="data-state">
          <h3>Ticket unavailable</h3>
          <p>{error}</p>
          <Link className="secondary" to="/tickets">
            Return to tickets
          </Link>
        </div>
      ) : (
        <article className="ticket-detail">
          {toast && (
            <div className="toast" role="status">
              {toast}
            </div>
          )}
          <div className="detail-main">
            <span className="eyebrow">Ticket #{ticket.id}</span>
            <h1>{ticket.title}</h1>
            <div className="detail-meta">
              <span className={`badge status-${ticket.status}`}>{statusLabels[ticket.status]}</span>
              <span className={`badge priority-${ticket.priority}`}>
                {priorityLabels[ticket.priority]} priority
              </span>
            </div>
            <section>
              <h3>Description</h3>
              <p>{ticket.description}</p>
            </section>
          </div>
          <aside className="detail-side">
            <h3>Details</h3>
            <dl>
              <div>
                <dt>Requester</dt>
                <dd>{ticket.creator_name}</dd>
              </div>
              <div>
                <dt>Created</dt>
                <dd>{new Date(ticket.created_at).toLocaleString()}</dd>
              </div>
              <div>
                <dt>Updated</dt>
                <dd>{new Date(ticket.updated_at).toLocaleString()}</dd>
              </div>
            </dl>
            {user.role === 'admin' && (
              <label className="field">
                <span>Status</span>
                <select
                  value={ticket.status}
                  disabled={busy}
                  onChange={(e) => updateStatus(e.target.value)}
                >
                  {Object.entries(statusLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {ticket.created_by === user.id && ticket.status === 'open' && (
              <div className="detail-actions">
                <button className="secondary" disabled={busy} onClick={() => setEditing(true)}>
                  Edit ticket
                </button>
                <button className="danger-button" disabled={busy} onClick={removeTicket}>
                  Delete ticket
                </button>
              </div>
            )}
          </aside>
        </article>
      )}
      {editing && (
        <TicketModal
          ticket={ticket}
          onClose={() => setEditing(false)}
          onSaved={(saved) => {
            setTicket((current) => ({ ...current, ...saved }))
            setEditing(false)
            setToast('Ticket updated')
          }}
        />
      )}
    </>
  )
}

// Where each role starts after signing in.
function homePath() {
  return '/tickets'
}

// Guard for pages that need a signed-in user. If nobody is signed in, go to /login and
// remember the page they asked for (in `state.from`) so login can send them back there.
function RequireAuth({ user, children }) {
  const location = useLocation()
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  return children
}

// Guard for /login and /register: a signed-in user has no business there, so send them on.
function GuestOnly({ user, children }) {
  const location = useLocation()
  if (user) return <Navigate to={location.state?.from ?? homePath(user)} replace />
  return children
}

function NotFound() {
  return (
    <main className="not-found">
      <div className="data-state">
        <span className="empty-icon">
          <Icon name="ticket" size={28} />
        </span>
        <h3>Page not found</h3>
        <p>The page you are looking for does not exist.</p>
        <Link className="primary" to="/">
          Go to my tickets
        </Link>
      </div>
    </main>
  )
}

function App() {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')

  // On first load, ask the server who is signed in (the session cookie is sent automatically).
  useEffect(() => {
    api('/api/me')
      .then((body) => setUser(body.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  // If any request finds the session gone, sign out locally; RequireAuth then shows /login.
  useEffect(() => {
    handleUnauthorized = () => {
      setNotice('Your session has expired. Please sign in again.')
      setUser(null)
    }
    return () => {
      handleUnauthorized = () => {}
    }
  }, [])

  function signIn(signedInUser) {
    setNotice('')
    setUser(signedInUser) // GuestOnly then redirects away from /login
  }

  async function logout() {
    try {
      await api('/api/auth/logout', { method: 'POST', body: '{}' })
    } catch {
      // Already signed out on the server; nothing else to do.
    }
    navigate('/login', { replace: true })
    setUser(null)
  }

  if (loading)
    return (
      <div className="page-loader">
        <div className="spinner" />
      </div>
    )

  // The route table: which component to show for which URL.
  return (
    <Routes>
      <Route path="/" element={<Navigate to={user ? homePath(user) : '/login'} replace />} />

      <Route
        path="/login"
        element={
          <GuestOnly user={user}>
            <AuthScreen mode="login" notice={notice} onAuth={signIn} />
          </GuestOnly>
        }
      />
      <Route
        path="/register"
        element={
          <GuestOnly user={user}>
            <AuthScreen mode="register" onAuth={signIn} />
          </GuestOnly>
        }
      />

      {/* Layout route: every page inside gets the sidebar. <Outlet /> marks where the page goes. */}
      <Route
        element={
          <RequireAuth user={user}>
            <AppShell user={user} onLogout={logout}>
              <Outlet />
            </AppShell>
          </RequireAuth>
        }
      >
        <Route path="/tickets" element={<Dashboard user={user} />} />
        <Route path="/tickets/:id" element={<TicketDetail user={user} />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default App
