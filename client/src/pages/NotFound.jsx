import { Link } from 'react-router'
import { Icon } from '../components/Icon'

export function NotFound() {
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
