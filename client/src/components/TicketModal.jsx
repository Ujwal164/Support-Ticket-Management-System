import { useState } from 'react'
import { api } from '../api'
import { priorityLabels } from '../constants'
import { Field } from './Field'
import { Modal } from './Modal'

// One form for both actions: pass `ticket` to edit it, leave it out to create a new one.
export function TicketModal({ ticket, onClose, onSaved }) {
  const isEdit = Boolean(ticket)
  const [values, setValues] = useState({
    title: ticket?.title ?? '',
    description: ticket?.description ?? '',
    priority: ticket?.priority ?? 'medium',
  })
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const update = (key) => (event) => setValues({ ...values, [key]: event.target.value })

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    setMessage('')
    try {
      const body = isEdit
        ? await api(`/api/tickets/${ticket.id}`, { method: 'PATCH', body: JSON.stringify(values) })
        : await api('/api/tickets', { method: 'POST', body: JSON.stringify(values) })
      onSaved(body.ticket)
    } catch (error) {
      setErrors(error.fields || {})
      setMessage(error.message)
      setBusy(false)
    }
  }

  return (
    <Modal title={isEdit ? `Edit ticket #${ticket.id}` : 'New ticket'} onClose={onClose}>
      <form onSubmit={submit}>
        {message && (
          <div className="alert error" role="alert">
            {message}
          </div>
        )}
        <Field
          label="Title"
          value={values.title}
          error={errors.title}
          onChange={update('title')}
          maxLength={150}
          required
          data-autofocus
        />
        <Field
          as="textarea"
          label="Description"
          hint="What happened, what you tried and what you expected."
          value={values.description}
          error={errors.description}
          onChange={update('description')}
          maxLength={5000}
          required
        />
        <Field as="select" label="Priority" value={values.priority} onChange={update('priority')}>
          {Object.entries(priorityLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Field>
        <div className="modal-actions">
          <button type="button" className="secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="primary" disabled={busy}>
            {busy ? 'Saving…' : isEdit ? 'Save changes' : 'Create ticket'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
