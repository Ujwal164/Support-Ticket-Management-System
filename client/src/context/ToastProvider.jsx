import { useCallback, useMemo, useRef, useState } from 'react'
import { Icon } from '../components/Icon'
import { ToastContext } from './toast-context'

const VISIBLE_MS = 4000
const EXIT_MS = 150

// Short confirmations after an action. They sit above the page, so they survive
// navigation (e.g. "Ticket deleted" shows on the list after leaving the detail page).
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const nextId = useRef(1)

  const dismiss = useCallback((id) => {
    setToasts((list) =>
      list.map((toast) => (toast.id === id ? { ...toast, leaving: true } : toast)),
    )
    setTimeout(() => setToasts((list) => list.filter((toast) => toast.id !== id)), EXIT_MS)
  }, [])

  const show = useCallback(
    (type, message) => {
      const id = nextId.current++
      // Keep at most three on screen.
      setToasts((list) => [...list.slice(-2), { id, type, message }])
      setTimeout(() => dismiss(id), VISIBLE_MS)
    },
    [dismiss],
  )

  const api = useMemo(
    () => ({
      success: (message) => show('success', message),
      error: (message) => show('error', message),
    }),
    [show],
  )

  return (
    <ToastContext value={api}>
      {children}
      <div className="toast-region" aria-live="polite">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`toast toast-${toast.type}${toast.leaving ? ' leaving' : ''}`}
            role={toast.type === 'error' ? 'alert' : 'status'}
          >
            <Icon name={toast.type === 'error' ? 'alert' : 'check'} size={18} />
            <span>{toast.message}</span>
            <button className="toast-close" onClick={() => dismiss(toast.id)} aria-label="Dismiss">
              <Icon name="close" size={16} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext>
  )
}
