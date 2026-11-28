import { useRef, useState } from 'react'
import { ArrowDownRight, ArrowRight, CheckCircle2, ChevronDown, FileUp, Layers3, Network, Play } from 'lucide-react'
import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api, errorMessage } from '../api'
import type { WorkspaceData } from '../types'
import { ErrorNote, Field, Jump, Panel, StatBand } from '../components/ui'

gsap.registerPlugin(useGSAP, ScrollTrigger)

function Distribution({ title, values }: { title: string; values: Record<string, number> }) {
  const rows = Object.entries(values).map(([name, count]) => ({ name, count }))
  return <Panel title={title} className="distribution">
    {rows.length ? <div role="img" aria-label={rows.map(({ name, count }) => `${name}: ${count}`).join(', ')} className="chart">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} layout="vertical" margin={{ left: 0, right: 10, top: 2, bottom: 0 }}>
          <XAxis type="number" allowDecimals={false} hide />
          <YAxis dataKey="name" type="category" width={82} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#405c56' }} />
          <Tooltip cursor={{ fill: '#eff5f1' }} />
          <Bar dataKey="count" fill="#62c89b" radius={[0, 4, 4, 0]} barSize={14} label={{ position: 'insideRight', fill: '#0d362d', fontSize: 11 }} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div> : <p className="muted">No records in this distribution.</p>}
  </Panel>
}

export default function Overview({ data, onImport }: { data: WorkspaceData; onImport: () => void }) {
  const { summary } = data
  const root = useRef<HTMLDivElement>(null)
  const [domain, setDomain] = useState(Object.keys(summary.domain_counts)[0] || '')
  const [paused, setPaused] = useState(false)
  const [file, setFile] = useState<File>()
  const [validation, setValidation] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
      ScrollTrigger.create({
        trigger: '.domain-story', start: 'top 20%', end: 'bottom 58%', pin: '.story-heading',
        pinSpacing: false, invalidateOnRefresh: true,
      })
      gsap.utils.toArray<HTMLElement>('.story-card').forEach((card, index) => {
        if (index === 0) return
        gsap.from(card, {
          y: 30 + index * 15,
          scrollTrigger: { trigger: card, start: 'top 96%', end: 'top 55%', scrub: true },
          ease: 'none',
        })
      })
    })
    return () => media.revert()
  }, { scope: root })

  async function importBook(activate: boolean) {
    if (!file) return
    setBusy(true)
    setError('')
    try {
      const response = await api.workbook(file, activate)
      if (activate) onImport()
      else setValidation(`${response.dataset.components} components and ${response.dataset.dependencies} dependencies validated.`)
    } catch (failure) {
      setValidation('')
      setError(errorMessage(failure))
    } finally {
      setBusy(false)
    }
  }

  const domains = Object.entries(summary.domain_counts)
  const shown = data.topology.components.filter(item => item.domain === domain)
  return <div ref={root} className="overview">
    <section className="hero">
      <div className="hero-copy">
        <h1 className="max-w-5xl">Know what breaks<br className="hero-break" /> before you ship.</h1>
        <p>Simulate an infrastructure change, trace the dependencies it exposes, and decide what to test before rollout.</p>
        <div className="button-row">
          <Jump to="#simulator">Run a simulation</Jump>
          <a className="button secondary" href="#infrastructure">Explore infrastructure</a>
        </div>
      </div>
      <div className="hero-media"><img src="/server-stack.webp" width="1672" height="941"
        alt="Graphite servers arranged across three translucent green circuit boards" fetchPriority="high" /></div>
    </section>
    <section aria-labelledby="topology-at-glance">
      <div className="section-heading">
        <h2 id="topology-at-glance">Infrastructure at a glance</h2>
        <span className="inline-status"><CheckCircle2 size={16} /> Dataset {summary.health.toLowerCase()}</span>
      </div>
      <StatBand className="overview-stats" entries={[
        ['Components', summary.components], ['Dependencies', summary.dependencies],
        ['Domains', summary.domains], ['Practice changes', summary.practice_changes],
      ]} />
      <div className="overview-bento grid-flow-dense">
        <Distribution title="Dependency strength" values={summary.strengths} />
        <Panel title="Topology diagnostics" className="diagnostics">
          <dl className="key-values"><div><dt>Cycle groups</dt><dd>{summary.cycles}</dd></div>
            <div><dt>Telemetry observations</dt><dd>{summary.observations}</dd></div>
            <div><dt>Dataset source</dt><dd>{summary.source_name}</dd></div>
          </dl>
          {!!summary.warnings.length && <ul className="list">{summary.warnings.map(warning => <li key={warning}>{warning}</li>)}</ul>}
        </Panel>
        <Distribution title="Declared evidence" values={summary.evidence} />
        <Distribution title="Component criticality" values={summary.criticality} />
      </div>
    </section>
    <section className="domain-story" aria-labelledby="domain-story-title">
      <div className="story-heading">
        <h2 id="domain-story-title">Follow the <span className="inline-picture" aria-hidden="true" /> dependencies.</h2>
        <p>Explore component ownership by domain, then follow the connections in the infrastructure graph.</p>
        <a className="text-link" href="#infrastructure">Open the infrastructure explorer <ArrowDownRight size={17} /></a>
      </div>
      <div className="story-deck">
        <div className="story-card domain-browser">
          <div className="domain-tabs" aria-label="Infrastructure domains">
            {domains.map(([name, count]) => <button className={domain === name ? 'active' : ''} key={name}
              type="button" aria-pressed={domain === name} onClick={() => setDomain(name)}>{name} <span>{count}</span></button>)}
          </div>
          <ul>{shown.map(item => <li key={item.component_id}><span>{item.name}</span><small>{item.owner || 'Unassigned'} · {item.criticality}</small></li>)}</ul>
        </div>
        <div className="story-card ribbon-card">
          <Network size={23} /><div>
            <h3>How dependencies are declared</h3>
            <div className="flow-labels" aria-label={Object.keys(summary.strengths).join(', ')}>
              <div className={`flow-track ${paused ? 'paused' : ''}`} aria-hidden="true">
                {[0, 1].map(sequence => <span key={sequence}>{Object.entries(summary.strengths).map(([label, count]) =>
                  <span key={label}>{label} <b>{count}</b></span>)}</span>)}
              </div>
            </div>
          </div>
          <button type="button" className="button ghost small" onClick={() => setPaused(!paused)}>{paused ? 'Play' : 'Pause'}</button>
        </div>
        <details className="story-card import-panel">
          <summary><Layers3 size={21} /><span>Import a compatible workbook</span><ChevronDown size={18} /></summary>
          <p>{data.can_activate_workbook
            ? 'Validate an XLSX with the participant sheet schema. Activating it changes your local workspace.'
            : 'Validate an XLSX against the participant sheet schema. The hosted workspace uses the fixed participant workbook.'}</p>
          <Field title="Select workbook"><input type="file" accept=".xlsx" onChange={event => {
            setFile(event.target.files?.[0]); setValidation(''); setError('')
          }} /></Field>
          {!!validation && <p className="inline-status" role="status"><CheckCircle2 size={16} />{validation}</p>}
          {error && <ErrorNote message={error} />}
          <div className="button-row"><button className="button secondary" type="button" disabled={!file || busy} onClick={() => void importBook(false)}><FileUp size={16} />Validate workbook</button>
            {data.can_activate_workbook && <button className="button primary" type="button" disabled={!validation || busy} onClick={() => void importBook(true)}>Activate import</button>}</div>
        </details>
      </div>
    </section>
    <section className="overview-action">
      <div><Play size={24} /><h2>Trace your first change.</h2><p>Start with a practice scenario or choose any component in this topology.</p></div>
      <a href="#simulator" className="button mint">Open Change Simulator <ArrowRight size={18} /></a>
    </section>
  </div>
}
