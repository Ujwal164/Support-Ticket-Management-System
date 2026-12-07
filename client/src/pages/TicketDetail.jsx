import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { api } from '../api'
import { TicketModal } from '../components/TicketModal'
import { priorityLabels, statusLabels } from '../constants'
import { useAuth } from '../context/auth-context'

export function TicketDetail() {
  const { user } = useAuth()
  const { id } = useParams()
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
