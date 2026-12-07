import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { api, setUnauthorizedHandler } from '../api'
import { AuthContext } from './auth-context'

export function AuthProvider({ children }) {
  const navigate = useNavigate()
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')

  // The session lives in an httpOnly cookie, so the only way to know who is signed in
  // after a page refresh is to ask the server.
  useEffect(() => {
    api('/api/me')
      .then((body) => setUser(body.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setNotice('Your session has expired. Please sign in again.')
      setUser(null)
    })
    return () => setUnauthorizedHandler(() => {})
  }, [])

  function signIn(signedInUser) {
    setNotice('')
    setUser(signedInUser)
  }

  async function logout() {
    try {
      await api('/api/auth/logout', { method: 'POST', body: '{}' })
    } catch {
      // The server session is already gone; signing out locally is all that is left.
    }
    navigate('/login', { replace: true })
    setUser(null)
  }

  return <AuthContext value={{ user, loading, notice, signIn, logout }}>{children}</AuthContext>
}
