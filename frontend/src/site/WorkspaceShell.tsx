import { useEffect, useState, type ReactNode } from 'react'
import { Folder, LogOut, Zap, PanelLeftClose, PanelLeftOpen, Network, Plug, FileText } from 'lucide-react'
import { useAuth } from '../auth'
import { signOutReliably } from '../insforge'
import { Brand } from './Shared'
import WorkspaceTools from '../workspace/WorkspaceTools'
import type { Component } from '../types'
import '../workspace/workspace.css'

export default function WorkspaceShell({ section, children, onWorkspace, operationBusy = false, components, onComponent }: {
  section: 'workspace' | 'benchmark'; children: ReactNode; onWorkspace?: () => void; operationBusy?: boolean; components?: Component[]; onComponent?: (id: string) => void
}) {
  const activeRoute = location.hash.slice(1)
  const { user, loading } = useAuth()
  const [collapsed, setCollapsed] = useState(false)
  const [dark, setDark] = useState(() => { try { return localStorage.getItem('blastradius-theme') === 'dark' } catch { return false } })
  useEffect(() => { try { localStorage.setItem('blastradius-theme', dark ? 'dark' : 'light') } catch { /* Preferences remain usable without storage. */ } }, [dark])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function signOut() {
    setBusy(true); setError('')
    try { await signOutReliably(); location.hash = 'login' }
    catch { setError('Could not sign out. Please retry.'); setBusy(false) }
  }
  return <div data-theme={dark ? 'dark' : 'light'} className={`product-site workspace-shell ${collapsed ? 'sidebar-collapsed' : ''} ${section === 'benchmark' ? 'benchmark-workspace' : ''}`}>
    <a href="#main-content" className="skip-link" onClick={event => {
      event.preventDefault(); document.getElementById('main-content')?.focus()
    }}>Skip to content</a>
    <aside className="workspace-sidebar">
      <div className="sidebar-brand"><Brand /><button type="button" className="sidebar-toggle" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}>{collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}</button></div>
      <nav aria-label="Workspace navigation">
        <a href="#dashboard" aria-current={section === 'workspace' ? 'page' : undefined} onClick={onWorkspace}><Folder size={19} /><span>Workspace</span></a>
        <a href="#simulator" aria-current={section === 'benchmark' && !['engineering', 'integrations', 'report'].includes(activeRoute) ? 'true' : undefined}><Zap size={19} /><span>Benchmark simulator</span></a>
        <a href="#engineering" aria-current={activeRoute === 'engineering' ? 'page' : undefined} title="Engineering overview"><Network size={19} /><span>Engineering overview</span></a>
        <a href="#integrations" aria-current={activeRoute === 'integrations' ? 'page' : undefined} title="Integrations"><Plug size={19} /><span>Integrations</span></a>
        <a href="#report" aria-current={activeRoute === 'report' ? 'page' : undefined} title="Impact report"><FileText size={19} /><span>Impact report</span></a>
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
    <div className="workspace-body"><WorkspaceTools dark={dark} onTheme={() => setDark(!dark)} components={components} onComponent={onComponent} />{children}</div>
  </div>
}
