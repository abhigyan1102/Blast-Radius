import { useState, type ReactNode } from 'react'
import { Folder, LogOut, Zap } from 'lucide-react'
import { useAuth } from '../auth'
import { signOutReliably } from '../insforge'
import { Brand } from './Shared'

export default function WorkspaceShell({ section, children, onWorkspace, operationBusy = false }: {
  section: 'workspace' | 'benchmark'; children: ReactNode; onWorkspace?: () => void; operationBusy?: boolean
}) {
  const { user, loading } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function signOut() {
    setBusy(true); setError('')
    try { await signOutReliably(); location.hash = 'login' }
    catch { setError('Could not sign out. Please retry.'); setBusy(false) }
  }
  return <div className={`product-site workspace-shell ${section === 'benchmark' ? 'benchmark-workspace' : ''}`}>
    <a href="#main-content" className="skip-link" onClick={event => {
      event.preventDefault(); document.getElementById('main-content')?.focus()
    }}>Skip to content</a>
    <aside className="workspace-sidebar">
      <Brand />
      <nav aria-label="Workspace navigation">
        <a href="#dashboard" aria-current={section === 'workspace' ? 'page' : undefined} onClick={onWorkspace}><Folder size={19} />Workspace</a>
        <a href="#simulator" aria-current={section === 'benchmark' ? 'true' : undefined}><Zap size={19} />Benchmark simulator</a>
      </nav>
      <div className="workspace-account">
        {loading ? <span role="status">Loading account…</span> : user ? <>
          <span className="account-initial">{(user.profile?.name as string || user.email || 'B').slice(0, 1).toUpperCase()}</span>
          <div><span>{user.profile?.name as string || 'Your workspace'}</span><small title={user.email}>{user.email}</small></div>
          <button type="button" aria-label="Sign out" onClick={() => void signOut()} disabled={busy || operationBusy}><LogOut size={18} /></button>
        </> : <a className="quiet-link" href="#login">Log in to your workspace</a>}
      </div>
      {error && <p className="product-error" role="alert">{error}</p>}
    </aside>
    {children}
  </div>
}
