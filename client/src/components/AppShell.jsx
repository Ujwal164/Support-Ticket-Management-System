import { Link, NavLink, Outlet } from 'react-router'
import { homePath, useAuth } from '../context/auth-context'
import { Icon } from './Icon'

// Layout for every signed-in page: sidebar on the left, the matched page in <Outlet />.
export function AppShell() {
  const { user, logout } = useAuth()
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" to={homePath(user)}>
          <span className="brand-mark small">
            <Icon name="ticket" size={20} />
          </span>
          <span>Support desk</span>
        </Link>
        <nav>
          <NavLink
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
            to={homePath(user)}
          >
            <Icon name="inbox" />
            <span>{user.role === 'admin' ? 'All tickets' : 'My tickets'}</span>
          </NavLink>
        </nav>
        <div className="sidebar-user">
          <div className="avatar">{user.name?.charAt(0).toUpperCase()}</div>
          <div>
            <strong>{user.name}</strong>
            <span>{user.role}</span>
          </div>
          <button className="icon-button" onClick={logout} title="Sign out">
            <Icon name="logout" />
          </button>
        </div>
      </aside>
      <main className="main-area">
        <Outlet />
      </main>
    </div>
  )
}
