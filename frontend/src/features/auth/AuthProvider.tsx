import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Role } from '../../domain/models'
import { api } from '../../lib/api'

interface Identity {
  id: string
  name: string
  role: Role
  email: string
  agencyId?: string
}

interface AuthState {
  identity: Identity | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

interface AuthSession {
  accessToken: string
  refreshToken: string
  expiresIn: number
}

function decodeClaims(token: string): Record<string, unknown> | null {
  try {
    return JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
  } catch {
    return null
  }
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [identity, setIdentity] = useState<Identity | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = sessionStorage.getItem('squadyatra_access_token')
    if (!token) {
      setLoading(false)
      return
    }
    const claims = decodeClaims(token)
    if (!claims || typeof claims.exp !== 'number' || claims.exp <= Date.now() / 1000) {
      sessionStorage.removeItem('squadyatra_access_token')
      sessionStorage.removeItem('squadyatra_refresh_token')
      setLoading(false)
      return
    }
    api<{ id: string; email: string; fullName: string }>('/api/users/me')
      .then((profile) => {
        const roleName = String(claims.user_role ?? 'CONSUMER').toLowerCase()
        const role: Role = roleName === 'admin' || roleName === 'agency' ? roleName : 'consumer'
        setIdentity({ id: profile.id, name: profile.fullName, email: profile.email, role })
      })
      .catch(() => {
        sessionStorage.removeItem('squadyatra_access_token')
        sessionStorage.removeItem('squadyatra_refresh_token')
        setIdentity(null)
      })
      .finally(() => setLoading(false))
  }, [])

  async function signIn(email: string, password: string) {
    setLoading(true)
    try {
      const session = await api<AuthSession>('/api/auth/login', {
        method: 'POST',
        authenticated: false,
        body: JSON.stringify({ email, password, requestedRole: 'CONSUMER' }),
      })
      sessionStorage.setItem('squadyatra_access_token', session.accessToken)
      sessionStorage.setItem('squadyatra_refresh_token', session.refreshToken)
      const claims = decodeClaims(session.accessToken)
      const profile = await api<{ id: string; email: string; fullName: string }>('/api/users/me')
      const roleName = String(claims?.user_role ?? 'CONSUMER').toLowerCase()
      const role: Role = roleName === 'admin' || roleName === 'agency' ? roleName : 'consumer'
      setIdentity({ id: profile.id, name: profile.fullName, email: profile.email, role })
    } finally {
      setLoading(false)
    }
  }

  async function signOut() {
    const refreshToken = sessionStorage.getItem('squadyatra_refresh_token')
    if (refreshToken) {
      await api('/api/auth/logout', {
        method: 'POST',
        authenticated: false,
        body: JSON.stringify({ refreshToken }),
      }).catch(() => undefined)
    }
    sessionStorage.removeItem('squadyatra_access_token')
    sessionStorage.removeItem('squadyatra_refresh_token')
    setIdentity(null)
  }

  return (
    <AuthContext.Provider value={{ identity, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('AuthProvider is missing')
  return value
}
