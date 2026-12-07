import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router'
import { homePath, useAuth } from '../context/auth-context'
import { Icon } from './Icon'

// Layout for every signed-in page. On desktop the sidebar is always visible; on phones
// it becomes a drawer opened from the menu button in the top bar.
export function AppShell() {
  const { user, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButtonRef = useRef(null)
  const firstLinkRef = useRef(null)
  const closeMenu = () => setMenuOpen(false)

  // While the drawer is open: focus its first link, and let Escape close it.
  useEffect(() => {
    if (!menuOpen) return
    const menuButton = menuButtonRef.current
    firstLinkRef.current?.focus()
    const onKeyDown = (event) => event.key === 'Escape' && setMenuOpen(false)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      menuButton?.focus()
    }
  }, [menuOpen])

  const pageLabel = user.role === 'admin' ? 'All tickets' : 'My tickets'

  return (
    <div className="app-shell">
      <header className="mobile-bar">
        <button
          ref={menuButtonRef}
          className="icon-button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
          aria-expanded={menuOpen}
          aria-controls="app-menu"
        >
          <Icon name="menu" />
        </button>
        <Link className="mobile-brand" to={homePath(user)}>
          Support desk
        </Link>
        <button className="icon-button" onClick={logout} aria-label="Sign out">
          <Icon name="logout" />
        </button>
      </header>

      {menuOpen && <div className="drawer-backdrop" onClick={closeMenu} />}

      <aside id="app-menu" className={`sidebar${menuOpen ? ' open' : ''}`}>
        <div className="sidebar-top">
          <Link className="brand" to={homePath(user)} onClick={closeMenu}>
            <span className="brand-mark small">
              <Icon name="ticket" size={20} />
            </span>
            <span>Support desk</span>
          </Link>
          <button className="icon-button drawer-close" onClick={closeMenu} aria-label="Close menu">
            <Icon name="close" />
          </button>
        </div>
        <nav>
          <NavLink
            ref={firstLinkRef}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
            to={homePath(user)}
            onClick={closeMenu}
          >
            <Icon name="inbox" />
            <span>{pageLabel}</span>
          </NavLink>
        </nav>
        <div className="sidebar-user">
          <div className="avatar">{user.name?.charAt(0).toUpperCase()}</div>
          <div>
            <strong>{user.name}</strong>
            <span>{user.role}</span>
          </div>
          <button className="icon-button" onClick={logout} aria-label="Sign out" title="Sign out">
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
