import { useState } from 'react'
import { api } from '../api'
import { Field } from './Field'
import { Icon } from './Icon'

// One form for both actions: pass `ticket` to edit it, leave it out to create a new one.
export function TicketModal({ ticket, onClose, onSaved }) {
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
      setErrors(error.fields || {})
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
