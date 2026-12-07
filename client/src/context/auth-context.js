import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)

// Gives any component the signed-in user plus signIn/logout, without passing props down.
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}
