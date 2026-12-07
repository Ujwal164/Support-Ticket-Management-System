import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { api } from '../api'
import { TicketModal } from '../components/TicketModal'
import { priorityLabels, statusLabels } from '../constants'
import { homePath, useAuth } from '../context/auth-context'
import { useApi } from '../hooks/useApi'

export function TicketDetail() {
  const { user } = useAuth()
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { data, loading, error, setData } = useApi(`/api/tickets/${id}`)
  const ticket = data?.ticket
  const [toast, setToast] = useState('')
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(false)

  // Back returns to the list the user came from (with its filters and page), if any.
  const backTo = location.state?.from ?? homePath(user)

  // PATCH responses have no creator_name, so merge them into the loaded ticket.
  function mergeTicket(saved) {
    setData((current) => ({ ticket: { ...current.ticket, ...saved } }))
  }

  async function updateStatus(status) {
    setBusy(true)
    setToast('')
    try {
      const body = await api(`/api/tickets/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      mergeTicket(body.ticket)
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
      navigate(backTo)
    } catch (requestError) {
      setToast(requestError.message)
      setBusy(false)
    }
  }

  return (
    <>
      <header className="detail-topbar">
        <Link className="back-button" to={backTo}>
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
          <Link className="secondary" to={backTo}>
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
            mergeTicket(saved)
            setEditing(false)
            setToast('Ticket updated')
          }}
        />
      )}
    </>
  )
}
