import { useId, useState } from 'react'
import { Icon } from './Icon'

// Label, control and one line under it: the error if there is one, otherwise the hint.
// `as` switches the control: input (default), textarea or select.
export function Field({ label, error, hint, as: Control = 'input', children, ...props }) {
  const id = useId()
  const messageId = `${id}-message`
  const message = error || hint
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Control
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={message ? messageId : undefined}
        {...props}
      >
        {children}
      </Control>
      {message && (
        <small id={messageId} className={error ? 'field-error' : 'field-hint'}>
          {message}
        </small>
      )}
    </div>
  )
}

export function PasswordField({ label, error, hint, ...props }) {
  const id = useId()
  const messageId = `${id}-message`
  const message = error || hint
  const [visible, setVisible] = useState(false)
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="password-input">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          aria-invalid={Boolean(error)}
          aria-describedby={message ? messageId : undefined}
          {...props}
        />
        <button
          type="button"
          className="reveal-button"
          onClick={() => setVisible((value) => !value)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
        >
          <Icon name={visible ? 'eyeOff' : 'eye'} />
        </button>
      </div>
      {message && (
        <small id={messageId} className={error ? 'field-error' : 'field-hint'}>
          {message}
        </small>
      )}
    </div>
  )
}
