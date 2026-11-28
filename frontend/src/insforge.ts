import { createClient } from '@insforge/sdk'

// Same-origin proxy keeps refresh cookies first-party. No admin credential belongs here.
export const authConfigured = Boolean(import.meta.env.VITE_INSFORGE_ANON_KEY)
export const insforge = createClient({
  baseUrl: `${window.location.origin}/insforge`,
  anonKey: import.meta.env.VITE_INSFORGE_ANON_KEY || '',
})

export async function signOutReliably() {
  const csrf = document.cookie.split('; ').find(value => value.startsWith('insforge_csrf_token='))?.split('=').slice(1).join('=')
  const response = await fetch('/insforge/api/auth/logout', { method: 'POST', credentials: 'include', headers: csrf ? { 'X-CSRF-Token': decodeURIComponent(csrf) } : {} })
  if (!response.ok) throw new Error('Could not end the server session. Please retry.')
  const { error } = await insforge.auth.signOut()
  if (error) throw error
}
