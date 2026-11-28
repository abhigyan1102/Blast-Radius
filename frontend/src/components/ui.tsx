import { AlertCircle, ArrowRight, CircleHelp, CircleMinus, CircleX, LoaderCircle, Radio } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Component, Counts, Risk } from '../types'

export const riskOrder: Record<Risk, number> = { High: 3, Degraded: 2, Uncertain: 1, Unexposed: 0 }
export const metrics: [keyof Counts, string][] = [
  ['downstream', 'Downstream exposed'], ['high', 'High'], ['degraded', 'Degraded'], ['uncertain', 'Uncertain'],
  ['exposed', 'Including root'], ['direct', 'Direct'], ['indirect', 'Indirect'], ['tier_zero', 'Downstream Tier 0'],
  ['domains', 'Affected domains'], ['owners', 'Affected owners'],
]
const riskGlyph = { High: CircleX, Degraded: CircleMinus, Uncertain: CircleHelp, Unexposed: Radio }

export function PageTitle({ title, subtitle }: { title: string; subtitle: string }) {
  return <div className="page-title"><h1>{title}</h1><p>{subtitle}</p></div>
}

export function Panel({ title, subtitle, actions, className = '', children }: {
  title?: string; subtitle?: string; actions?: ReactNode; className?: string; children: ReactNode
}) {
  return <section className={`panel ${className}`}>
    {(title || actions) && <header className="panel-head">
      <div>{title && <h2>{title}</h2>}{subtitle && <p>{subtitle}</p>}</div>{actions}
    </header>}
    {children}
  </section>
}

export function Field({ title, children, hint }: { title: string; children: ReactNode; hint?: string }) {
  return <label className="field"><span>{title}</span>{children}{hint && <small>{hint}</small>}</label>
}

export function StatBand({ entries, className = '' }: { entries: [string, number | string][]; className?: string }) {
  return <dl className={`stat-band ${className}`}>{entries.map(([label, number]) =>
    <div key={label}><dt>{label}</dt><dd>{number}</dd></div>)}</dl>
}

export function RiskBadge({ risk, root = false }: { risk: Risk; root?: boolean }) {
  const Icon = root ? Radio : riskGlyph[risk]
  return <span className={`risk-badge risk-${root ? 'root' : risk.toLowerCase()}`}><Icon size={13} />{root ? 'Root · High' : risk}</span>
}

export function ErrorNote({ message }: { message: string }) {
  return <div className="notice error" role="alert"><AlertCircle size={18} /><span>{message}</span></div>
}

export function Loading({ label = 'Loading workspace' }: { label?: string }) {
  return <div className="empty" role="status"><LoaderCircle size={26} className="spin" /><p>{label}</p></div>
}

export function Empty({ title, children }: { title: string; children: ReactNode }) {
  return <section className="empty"><h2>{title}</h2><p>{children}</p></section>
}

export function ComponentName({ item }: { item: Component }) {
  return <span className="component-name"><strong>{item.name}</strong><small>{item.component_id} · {item.domain}</small></span>
}

export function Jump({ to, children }: { to: string; children: ReactNode }) {
  return <a className="button primary" href={to}>{children}<ArrowRight size={17} /></a>
}

export function latency(value: number | null) { return value === null ? '—' : `${value} ms` }
