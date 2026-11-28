import { useMemo, useState } from 'react'
import { ChevronRight, Network, RotateCcw, Search, Workflow } from 'lucide-react'
import DependencyGraph from '../components/DependencyGraph'
import { Empty, Field, PageTitle, Panel } from '../components/ui'
import type { Dependency, WorkspaceData } from '../types'

const all = { search: '', domain: '', strength: '', contract_type: '', evidence: '' }
const fields = [
  { key: 'strength', title: 'Strength' }, { key: 'contract_type', title: 'Contract' }, { key: 'evidence', title: 'Evidence' },
] as const

export default function Infrastructure({ data, initialSelection = '' }: { data: WorkspaceData; initialSelection?: string }) {
  const [filters, setFilters] = useState(all)
  const [selected, setSelected] = useState(initialSelection)
  const [focused, setFocused] = useState(false)
  const [cyclesOnly, setCyclesOnly] = useState(false)
  const { topology } = data
  const manager = useMemo(() => new Map(topology.components.map(x => [x.component_id, x])), [topology.components])
  const component = manager.get(selected)
  const cycleIds = topology.cycles.flat()
  const dependencies = topology.dependencies.filter(edge => fields.every(({ key }) => !filters[key] || edge[key] === filters[key]))
  const neighbors = new Map<string, string>()
  if (selected) {
    neighbors.set(selected, 'Selected')
    for (const edge of dependencies) {
      if (edge.consumer_id === selected && edge.provider_id !== selected) {
        neighbors.set(edge.provider_id, neighbors.get(edge.provider_id) === 'Consumer' ? 'Provider & consumer' : 'Provider')
      }
      if (edge.provider_id === selected && edge.consumer_id !== selected) {
        neighbors.set(edge.consumer_id, neighbors.get(edge.consumer_id) === 'Provider' ? 'Provider & consumer' : 'Consumer')
      }
    }
  }
  const connected = new Set(dependencies.flatMap(edge => [edge.provider_id, edge.consumer_id]))
  const hasEdgeFilter = fields.some(({ key }) => filters[key])
  const query = filters.search.trim().toLowerCase()
  const visible = topology.components.filter(item => {
    const id = item.component_id
    return (!query || `${id} ${item.name}`.toLowerCase().includes(query) || focused && id === selected)
      && (!filters.domain || item.domain === filters.domain || focused && id === selected)
      && (!hasEdgeFilter || connected.has(id) || focused && id === selected)
      && (!cyclesOnly || cycleIds.includes(id))
      && (!focused || !selected || neighbors.has(id))
  })
  const visibleIds = new Set(visible.map(item => item.component_id))
  const graphEdges = dependencies.filter(edge => visibleIds.has(edge.consumer_id) && visibleIds.has(edge.provider_id)
    && (!focused || !selected || edge.consumer_id === selected || edge.provider_id === selected))
  const upstream = topology.dependencies.filter(edge => edge.consumer_id === selected)
  const downstream = topology.dependencies.filter(edge => edge.provider_id === selected)

  function relationship(edge: Dependency, other: string) {
    return <li key={edge.edge_id}><button onClick={() => { setSelected(other); setFilters({ ...filters, search: '' }) }} type="button">
      <span><strong>{manager.get(other)?.name || other}</strong><small>{edge.edge_id} · {edge.contract_type} · {edge.strength} · {edge.evidence}</small></span>
      <ChevronRight size={16} />
    </button></li>
  }

  return <>
    <PageTitle title="Infrastructure Explorer" subtitle="Explore the dependency graph, contract types, and component ownership." />
    <div className="filter-bar">
      <Field title="Search components"><span className="search-input"><Search size={17} /><input type="search" value={filters.search} placeholder="Component ID or name"
        onChange={event => {
          const search = event.target.value
          const exact = topology.components.find(item => item.component_id.toLowerCase() === search.trim().toLowerCase()
            || item.name.toLowerCase() === search.trim().toLowerCase())
          setFilters({ ...filters, search })
          if (exact) setSelected(exact.component_id)
        }} /></span></Field>
      <Field title="Domain"><select value={filters.domain} onChange={event => setFilters({ ...filters, domain: event.target.value })}>
        <option value="">All domains</option>{Object.keys(data.summary.domain_counts).map(value => <option key={value}>{value}</option>)}</select></Field>
      {fields.map(({ key, title }) => <Field title={title} key={key}>
        <select value={filters[key]} onChange={event => setFilters({ ...filters, [key]: event.target.value })}>
          <option value="">Any {title.toLowerCase()}</option>
          {[...new Set(topology.dependencies.map(edge => edge[key]))].sort().map(value => <option key={value}>{value}</option>)}
        </select>
      </Field>)}
      <button type="button" className="button secondary" onClick={() => { setFilters(all); setFocused(false); setCyclesOnly(false); setSelected('') }}><RotateCcw size={15} />Reset</button>
    </div>
    <div className="explorer-split">
      <div className="stack">
        <Panel title="Dependency graph" subtitle={`${visible.length} components · ${graphEdges.length} directed edges`}
          className="graph-panel" actions={<div className="button-row">
            <button type="button" className="button secondary small" disabled={!selected} aria-pressed={focused} onClick={() => { setFocused(!focused); if (!focused) setFilters({ ...filters, search: '' }) }}><Network size={15} />Neighborhood</button>
            <button type="button" className="button secondary small" aria-pressed={cyclesOnly} onClick={() => setCyclesOnly(!cyclesOnly)}><Workflow size={15} />Cycles only</button>
          </div>}>
          <DependencyGraph components={visible} dependencies={graphEdges} selected={selected} onSelect={setSelected}
            roles={Object.fromEntries(neighbors)} cycleIds={cycleIds} layout={focused && selected ? 'neighborhood' : 'domains'} />
        </Panel>
        <Panel title="Cycle groups" subtitle="These components can reach one another through directed dependency paths.">
          {topology.cycles.length ? <ul className="cycle-groups">
            {topology.cycles.map(group => <li key={group.join('|')}>
              {group.map(id => <button type="button" className="chip" key={id} onClick={() => { setSelected(id); setFilters(all) }}>{id}</button>)}
            </li>)}
          </ul> : <p className="muted">The active topology has no directed cycle groups.</p>}
        </Panel>
      </div>
      <Panel title={component?.name || 'Component details'} subtitle={component?.component_id} className="inspector">
        {component ? <>
          <dl className="key-values">{[['Domain', component.domain], ['Type', component.type], ['Owner', component.owner],
            ['Version', component.version], ['Criticality', component.criticality]].map(([label, value]) =>
            <div key={label}><dt>{label}</dt><dd>{value || 'Unknown'}</dd></div>)}</dl>
          <h3>Upstream providers ({upstream.length})</h3>
          {upstream.length ? <ul className="relationship-list">{upstream.map(edge => relationship(edge, edge.provider_id))}</ul> : <p className="muted">No declared upstream providers.</p>}
          <h3>Downstream consumers ({downstream.length})</h3>
          {downstream.length ? <ul className="relationship-list">{downstream.map(edge => relationship(edge, edge.consumer_id))}</ul> : <p className="muted">No declared downstream consumers.</p>}
        </> : <Empty title="Inspect a component">Select a graph node or search for its component ID.</Empty>}
      </Panel>
    </div>
  </>
}
