import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { api } from '../api'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Field } from '../components/Field'
import { Icon } from '../components/Icon'
import { TicketModal } from '../components/TicketModal'
import { priorityLabels, statusLabels } from '../constants'
import { homePath, useAuth } from '../context/auth-context'
import { useToast } from '../context/toast-context'
import { useApi } from '../hooks/useApi'

export function TicketDetail() {
  const { user } = useAuth()
  const toast = useToast()
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { data, loading, error, setData } = useApi(`/api/tickets/${id}`)
  const ticket = data?.ticket
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)

  // Back returns to the list the user came from (with its filters and page), if any.
  const backTo = location.state?.from ?? homePath(user)

  // PATCH responses have no creator_name, so merge them into the loaded ticket.
  function mergeTicket(saved) {
    setData((current) => ({ ticket: { ...current.ticket, ...saved } }))
  }

  async function changeStatus(status) {
    setBusy(true)
    try {
      const body = await api(`/api/tickets/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      })
      mergeTicket(body.ticket)
      toast.success(`Status changed to ${statusLabels[status]}`)
    } catch (requestError) {
      toast.error(requestError.message)
    } finally {
      setBusy(false)
    }
  }

  async function deleteTicket() {
    setBusy(true)
    try {
      await api(`/api/tickets/${id}`, { method: 'DELETE' })
      toast.success('Ticket deleted')
      navigate(backTo)
    } catch (requestError) {
      toast.error(requestError.message)
      setConfirmingDelete(false)
      setBusy(false)
    }
  }

  const isOwner = ticket?.created_by === user.id

  return (
    <>
      <header className="detail-topbar">
        <Link className="back-button" to={backTo}>
          <Icon name="back" size={16} /> Back to tickets
        </Link>
      </header>
      {loading ? (
        <div className="data-state">
          <div className="spinner" />
          <p>Loading ticket…</p>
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
          <div className="detail-main">
            <p className="ticket-number">Ticket #{ticket.id}</p>
            <h1>{ticket.title}</h1>
            <div className="detail-meta">
              <span className={`badge status-${ticket.status}`}>{statusLabels[ticket.status]}</span>
              <span className={`badge priority-${ticket.priority}`}>
                {priorityLabels[ticket.priority]} priority
              </span>
            </div>
            <section>
              <h2>Description</h2>
              <p>{ticket.description}</p>
            </section>
          </div>
          <aside className="detail-side">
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
              <Field
                as="select"
                label="Status"
                value={ticket.status}
                disabled={busy}
                onChange={(e) => changeStatus(e.target.value)}
              >
                {Object.entries(statusLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Field>
            )}
            {isOwner && ticket.status === 'open' && (
              <div className="detail-actions">
                <button className="secondary" disabled={busy} onClick={() => setEditing(true)}>
                  Edit ticket
                </button>
                <button
                  className="danger-button"
                  disabled={busy}
                  onClick={() => setConfirmingDelete(true)}
                >
                  Delete ticket
                </button>
              </div>
            )}
            {isOwner && ticket.status !== 'open' && (
              <p className="side-note">
                This ticket is being handled, so it can no longer be edited or deleted.
              </p>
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
            toast.success('Changes saved')
          }}
        />
      )}
      {confirmingDelete && (
        <ConfirmDialog
          title={`Delete ticket #${ticket.id}?`}
          message="The ticket is removed for good. This can’t be undone."
          confirmLabel="Delete ticket"
          busyLabel="Deleting…"
          busy={busy}
          onConfirm={deleteTicket}
          onCancel={() => setConfirmingDelete(false)}
        />
      )}
    </>
  )
}
