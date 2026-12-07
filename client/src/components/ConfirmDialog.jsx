import { Modal } from './Modal'

// Asks before an action that cannot be undone. Cancel gets the focus, so pressing
// Enter by habit does not confirm the delete.
export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  busyLabel,
  busy,
  onConfirm,
  onCancel,
}) {
  return (
    <Modal title={title} onClose={onCancel} size="small">
      <p className="modal-text">{message}</p>
      <div className="modal-actions">
        <button className="secondary" onClick={onCancel} disabled={busy} data-autofocus>
          Cancel
        </button>
        <button className="danger-solid" onClick={onConfirm} disabled={busy}>
          {busy ? busyLabel : confirmLabel}
        </button>
      </div>
    </Modal>
  )
}
