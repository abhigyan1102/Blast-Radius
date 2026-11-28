import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from '../lib/supabase'

interface SignUpInput {
  email: string
  password: string
  fullName: string
  organization: string
}

interface AuthActionResult {
  error: string | null
  needsEmailVerification?: boolean
}

interface AuthContextValue {
  user: User | null
  session: Session | null
  loading: boolean
  isConfigured: boolean
  signIn: (email: string, password: string) => Promise<AuthActionResult>
  signUp: (input: SignUpInput) => Promise<AuthActionResult>
  resetPassword: (email: string) => Promise<AuthActionResult>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

const NOT_CONFIGURED_ERROR =
  'Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to frontend/.env and restart the dev server.'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured)

  useEffect(() => {
    if (!supabase) {
      setLoading(false)
      return
    }

    let mounted = true

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      setSession(data.session)
      setLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return
      setSession(nextSession)
      setLoading(false)
    })

    return () => {
      mounted = false
      subscription.unsubscribe()
    }
  }, [])

  async function signIn(email: string, password: string): Promise<AuthActionResult> {
    if (!supabase) return { error: NOT_CONFIGURED_ERROR }

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    return { error: error ? error.message : null }
  }

  async function signUp({
    email,
    password,
    fullName,
    organization,
  }: SignUpInput): Promise<AuthActionResult> {
    if (!supabase) return { error: NOT_CONFIGURED_ERROR }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          organization: organization.trim(),
        },
        emailRedirectTo: window.location.origin,
      },
    })

    if (error) {
      return { error: error.message }
    }

    const needsEmailVerification = !data.session
    return { error: null, needsEmailVerification }
  }

  async function resetPassword(email: string): Promise<AuthActionResult> {
    if (!supabase) return { error: NOT_CONFIGURED_ERROR }

    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin,
    })

    return { error: error ? error.message : null }
  }

  async function signOut(): Promise<void> {
    if (!supabase) return
    await supabase.auth.signOut()
  }

  return (
    <AuthContext.Provider
      value={{
        user: session?.user ?? null,
        session,
        loading,
        isConfigured: isSupabaseConfigured,
        signIn,
        signUp,
        resetPassword,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return ctx
}
