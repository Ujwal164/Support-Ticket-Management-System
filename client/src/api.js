// In development the API runs on its own port. In production Express serves this app
// itself, so requests go to the same address (empty prefix). VITE_API_URL overrides both.
const API_URL = import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? 'http://localhost:3001' : '')

let onUnauthorized = () => {}

// AuthProvider registers a handler here so an expired session sends the user to /login.
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler
}

// Every request goes through here: sends the session cookie and turns the server's
// error shape { error: { message, fields } } into a thrown Error the forms can display.
export async function api(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  })
  if (response.status === 204) return null
  const body = await response.json().catch(() => null)

  // A 401 from /api/me or the auth routes means "not signed in" or "wrong password",
  // not an expired session, so those are left to the caller.
  if (response.status === 401 && path !== '/api/me' && !path.startsWith('/api/auth/')) {
    onUnauthorized()
  }
  if (!response.ok) {
    const error = new Error(body?.error?.message || 'Request failed')
    error.fields = body?.error?.fields || {}
    error.status = response.status
    throw error
  }
  return body
}
