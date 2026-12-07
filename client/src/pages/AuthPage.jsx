import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { api } from '../api'
import { Field } from '../components/Field'
import { Icon } from '../components/Icon'
import { useAuth } from '../context/auth-context'

// One page for /login and /register; `mode` decides which form is shown.
export function AuthPage({ mode }) {
  const { notice, signIn } = useAuth()
  const [values, setValues] = useState({ name: '', email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [toast, setToast] = useState(mode === 'login' ? notice : '')
  const [busy, setBusy] = useState(false)
  const location = useLocation()

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    setToast('')
    try {
      const body =
        mode === 'register'
          ? await api('/api/auth/register', { method: 'POST', body: JSON.stringify(values) })
          : await api('/api/auth/login', {
              method: 'POST',
              body: JSON.stringify({ email: values.email, password: values.password }),
            })
      signIn(body.user)
    } catch (error) {
      setErrors(error.fields || {})
      setToast(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-brand">
        <div className="brand-mark">
          <Icon name="ticket" size={24} />
        </div>
        <h1>Support desk</h1>
        <p>Fast answers, clear ownership, and every request in one place.</p>
        <div className="brand-lines">
          <span />
          <span />
          <span />
        </div>
      </section>
      <section className="auth-card-wrap">
        <form className="auth-card" onSubmit={submit}>
          <div className="auth-heading">
            <span className="eyebrow">{mode === 'login' ? 'Welcome back' : 'Create account'}</span>
            <h2>{mode === 'login' ? 'Sign in to your desk' : 'Join the support desk'}</h2>
          </div>
          {toast && (
            <div className="toast error" role="alert">
              {toast}
            </div>
          )}
          {mode === 'register' && (
            <Field
              label="Full name"
              name="name"
              value={values.name}
              error={errors.name}
              onChange={(e) => setValues({ ...values, name: e.target.value })}
              placeholder="Alex Morgan"
              required
            />
          )}
          <Field
            label="Email address"
            name="email"
            type="email"
            value={values.email}
            error={errors.email}
            onChange={(e) => setValues({ ...values, email: e.target.value })}
            placeholder="you@example.com"
            required
          />
          <Field
            label="Password"
            name="password"
            type="password"
            value={values.password}
            error={errors.password}
            onChange={(e) => setValues({ ...values, password: e.target.value })}
            placeholder="At least 8 characters"
            required
          />
          <button className="primary wide" type="submit" disabled={busy}>
            {busy ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>
          <p className="auth-switch">
            {mode === 'login' ? 'New to the desk?' : 'Already have an account?'}
            {/* Pass `state.from` along so the user still returns to the page they wanted. */}
            <Link to={mode === 'login' ? '/register' : '/login'} state={location.state} replace>
              {mode === 'login' ? 'Create account' : 'Sign in'}
            </Link>
          </p>
        </form>
      </section>
    </main>
  )
}
