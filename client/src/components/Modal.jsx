import { useEffect, useId, useRef } from 'react'
import { Icon } from './Icon'

const FOCUSABLE = 'button, input, select, textarea, a[href]'

// Dialog shell used by the ticket form and the delete confirmation.
// Escape and a click on the backdrop close it; Tab stays inside it while it is open;
// focus returns to the button that opened it.
export function Modal({ title, onClose, size, children }) {
  const titleId = useId()
  const panelRef = useRef(null)
  // Read the latest onClose without re-running the focus effect on every render.
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    const opener = document.activeElement
    const panel = panelRef.current
    const focusable = () => [...panel.querySelectorAll(FOCUSABLE)].filter((el) => !el.disabled)
    ;(panel.querySelector('[data-autofocus]') ?? focusable()[0])?.focus()

    function onKeyDown(event) {
      if (event.key === 'Escape') onCloseRef.current()
      if (event.key !== 'Tab') return
      const items = focusable()
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      opener?.focus?.()
    }
  }, [])

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <section
        ref={panelRef}
        className={`modal${size === 'small' ? ' modal-small' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <header>
          <h2 id={titleId}>{title}</h2>
          <button className="icon-button" onClick={onClose} aria-label="Close">
            <Icon name="close" />
          </button>
        </header>
        <div className="modal-body">{children}</div>
      </section>
    </div>
  )
}
