import { createContext, useContext, type ReactNode } from 'react'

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

interface AuthUser {
  id: string
  email: string | null
  user_metadata?: {
    full_name?: string
    organization?: string
  }
}

interface AuthContextValue {
  user: AuthUser | null
  loading: boolean
  isConfigured: boolean
  signIn: (email: string, password: string) => Promise<AuthActionResult>
  signUp: (input: SignUpInput) => Promise<AuthActionResult>
  resetPassword: (email: string) => Promise<AuthActionResult>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

const AUTH_NOT_CONFIGURED_ERROR = 'Authentication is not connected yet.'

export function AuthProvider({ children }: { children: ReactNode }) {
  return (
    <AuthContext.Provider
      value={{
        user: null,
        loading: false,
        isConfigured: false,
        signIn: async () => ({ error: AUTH_NOT_CONFIGURED_ERROR }),
        signUp: async (_input: SignUpInput) => ({
          error: AUTH_NOT_CONFIGURED_ERROR,
        }),
        resetPassword: async (_email: string) => ({
          error: AUTH_NOT_CONFIGURED_ERROR,
        }),
        signOut: async () => {},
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
