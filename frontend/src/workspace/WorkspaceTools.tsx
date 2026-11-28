import { useEffect, useRef, useState } from 'react'
import { Moon, Search, Sun, X } from 'lucide-react'
import type { Component } from '../types'
import { workspacePages } from './navigation'

export default function WorkspaceTools({ dark, onTheme, components = [], onComponent }: {
  dark: boolean; onTheme: () => void; components?: Component[]; onComponent?: (id: string) => void
}) {
  const command = useRef<HTMLDialogElement>(null)
  const [query, setQuery] = useState('')
  const search = query.trim().toLowerCase()
  const pages = workspacePages.filter(item => `${item.label} ${item.detail}`.toLowerCase().includes(search))
  const nodes = search ? components.filter(item => `${item.name} ${item.component_id} ${item.owner || ''}`.toLowerCase().includes(search)).slice(0, 12) : []
  function openSearch() { setQuery(''); command.current?.showModal() }
  useEffect(() => {
    function keyboard(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        if (command.current?.open) command.current.close()
        else openSearch()
      }
    }
    document.addEventListener('keydown', keyboard)
    return () => document.removeEventListener('keydown', keyboard)
  }, [])
  return <>
    <div className="workspace-tools">
      <button type="button" title="Search pages and loaded components (Ctrl or Command K)" onClick={openSearch}><Search size={17} /><span>Search</span></button>
      <button type="button" onClick={onTheme} aria-label={dark ? 'Use light theme' : 'Use dark theme'} title={dark ? 'Use light theme' : 'Use dark theme'}>{dark ? <Sun size={17} /> : <Moon size={17} />}</button>
    </div>
    <dialog ref={command} className="workspace-dialog" aria-labelledby="command-title">
      <div className="dialog-heading"><h2 id="command-title">Find your next step</h2><button type="button" aria-label="Close search" onClick={() => command.current?.close()}><X size={20} /></button></div>
      <label className="field"><span>Search pages and loaded components</span><input autoFocus type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Try simulator, S006, or an owner" /></label>
      <div className="command-results">
        {pages.map(item => <a key={item.id} href={`#${item.id}`} onClick={() => command.current?.close()}><strong>{item.label}</strong><small>{item.detail}</small></a>)}
        {nodes.map(item => <button key={item.component_id} type="button" onClick={() => { onComponent?.(item.component_id); location.hash = 'infrastructure'; command.current?.close() }}><strong>{item.name}</strong><small>{item.component_id} · {item.domain} · {item.owner || 'Owner unknown'}</small></button>)}
        {!pages.length && !nodes.length && <p>No matching pages or loaded components.</p>}
      </div>
      <p className="scope-note">Tab to a result, Enter to open, Escape to close. Component search is available when the benchmark is loaded.</p>
    </dialog>
  </>
}
