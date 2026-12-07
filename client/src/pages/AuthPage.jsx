import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { api } from '../api'
import { Field, PasswordField } from '../components/Field'
import { Icon } from '../components/Icon'
import { useAuth } from '../context/auth-context'

// One page for /login and /register; `mode` decides which form is shown.
export function AuthPage({ mode }) {
  const isLogin = mode === 'login'
  const { notice, signIn } = useAuth()
  const location = useLocation()
  const [values, setValues] = useState({ name: '', email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState(isLogin ? notice : '')
  const [busy, setBusy] = useState(false)

  const update = (key) => (event) => setValues({ ...values, [key]: event.target.value })

  async function submit(event) {
    event.preventDefault()
    setBusy(true)
    setErrors({})
    setMessage('')
    try {
      const body = isLogin
        ? await api('/api/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email: values.email, password: values.password }),
          })
        : await api('/api/auth/register', { method: 'POST', body: JSON.stringify(values) })
      signIn(body.user)
    } catch (error) {
      setErrors(error.fields || {})
      setMessage(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-brand">
        <span className="brand-mark">
          <Icon name="ticket" size={24} />
        </span>
        <h1>Support desk</h1>
        <p>Raise a request, follow its progress and see when it is resolved.</p>
      </section>

      <section className="auth-card-wrap">
        <form className="auth-card" onSubmit={submit}>
          <h2>{isLogin ? 'Sign in' : 'Create an account'}</h2>
          {message && (
            <div className="alert error" role="alert">
              {message}
            </div>
          )}
          {!isLogin && (
            <Field
              label="Full name"
              name="name"
              autoComplete="name"
              value={values.name}
              error={errors.name}
              onChange={update('name')}
              required
            />
          )}
          <Field
            label="Email"
            name="email"
            type="email"
            autoComplete="email"
            value={values.email}
            error={errors.email}
            onChange={update('email')}
            required
          />
          <PasswordField
            label="Password"
            name="password"
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            hint={isLogin ? undefined : 'At least 8 characters.'}
            value={values.password}
            error={errors.password}
            onChange={update('password')}
            required
          />
          <button className="primary wide" type="submit" disabled={busy}>
            {busy ? 'Please wait…' : isLogin ? 'Sign in' : 'Create account'}
          </button>
          <p className="auth-switch">
            {isLogin ? 'No account yet?' : 'Already have an account?'}{' '}
            {/* Pass `state.from` along so the user still returns to the page they wanted. */}
            <Link to={isLogin ? '/register' : '/login'} state={location.state} replace>
              {isLogin ? 'Create one' : 'Sign in'}
            </Link>
          </p>
        </form>
      </section>
    </main>
  )
}
