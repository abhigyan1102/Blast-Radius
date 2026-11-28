import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { authConfigured, insforge } from './insforge'

type User = NonNullable<Awaited<ReturnType<typeof insforge.auth.getCurrentUser>>['data']>['user']
const AuthContext = createContext<{ user: User; loading: boolean; error: string; refresh: () => Promise<void> }>({ user: null, loading: true, error: '', refresh: async () => {} })
let initialSession: ReturnType<typeof insforge.auth.getCurrentUser> | undefined
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  async function refresh() {
    const { data, error: failure } = await insforge.auth.getCurrentUser()
    setUser(data?.user ?? null)
    setError(failure && (failure.statusCode >= 500 || failure.statusCode === 0) ? 'Authentication is temporarily unavailable. Please retry.' : '')
    setLoading(false)
  }
  useEffect(() => {
    let active = true
    if (!authConfigured) { setLoading(false); return }
    initialSession ??= insforge.auth.getCurrentUser()
    void initialSession.then(({ data, error: failure }) => {
      if (active) { setUser(data?.user ?? null); setLoading(false); setError(failure && (failure.statusCode >= 500 || failure.statusCode === 0) ? 'Authentication is temporarily unavailable. Please retry.' : '') }
    }).catch(() => { if (active) { setLoading(false); setError('Cannot reach authentication. Please retry.') } })
    const unsubscribe = insforge.auth.onAuthStateChange(event => {
      if (event === 'signedOut') { if (active) { setUser(null); setLoading(false) } }
      else void insforge.auth.getCurrentUser().then(({ data }) => { if (active) { setUser(data?.user ?? null); setLoading(false) } })
    })
    return () => { active = false; unsubscribe() }
  }, [])
  return <AuthContext.Provider value={{ user, loading, error, refresh }}>{children}</AuthContext.Provider>
}
export function useAuth() { return useContext(AuthContext) }
