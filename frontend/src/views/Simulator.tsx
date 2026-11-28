import { useMemo, useRef, useState, type FormEvent } from 'react'
import { ArrowDown, ArrowRight, Download, FlaskConical, Play, RotateCcw, Search } from 'lucide-react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { NetworkArt } from '../site/Shared'
import { api, errorMessage, scenarioFromPractice } from '../api'
import DependencyGraph from '../components/DependencyGraph'
import ScenarioFields, { blankScenario } from '../components/ScenarioFields'
import { Empty, ErrorNote, Field, latency, Loading, metrics, PageTitle, Panel, RiskBadge, riskOrder, StatBand } from '../components/ui'
import type { Affected, Risk, Scenario, Simulation, WorkspaceData } from '../types'

function PathInspector({ item, names }: { item: Affected; names: Map<string, string> }) {
  return <Panel title="Path inspector" subtitle={`${item.component_name} · ${item.component_id}`} className="path-inspector">
    <RiskBadge risk={item.risk} root={item.is_root} />
    <ol className="path-chain">{item.strongest_path.map((node, i) => <li key={node}>
      {!!i && <ArrowRight size={15} aria-hidden />}<span><strong>{node}</strong> {names.get(node)}</span>
    </li>)}</ol>
    <p>{item.explanation}</p>
    <p className="muted">Rules applied · {item.rule_ids.join(', ')}. Minimum distance · {item.minimum_hop_distance}.</p>
    {!!item.evidence_summary.length && <div className="table-scroll">
      <table><caption className="sr-only">Dependency evidence for the strongest path</caption>
        <thead><tr><th>Edge</th><th>Contract</th><th>Strength</th><th>Evidence</th><th>Edge risk</th><th>Historical telemetry</th></tr></thead>
        <tbody>{item.evidence_summary.map(({ edge, risk, telemetry }) => <tr key={edge.edge_id}>
          <td><strong>{edge.edge_id}</strong><small>{edge.provider_id} → {edge.consumer_id}</small></td>
          <td>{edge.contract_type}</td><td>{edge.strength}</td><td>{edge.evidence}</td><td><RiskBadge risk={risk} /></td>
          <td>{telemetry?.observation_count ? <>
            {telemetry.observation_count} observations · {telemetry.total_calls} calls
            <small>{telemetry.timeout_observations} timeouts · p95 {latency(telemetry.latency_p95_ms)}</small>
          </> : 'No recorded observations'}</td>
        </tr>)}</tbody>
      </table>
    </div>}
    <h3>Recommended action</h3>
    {item.recommended_actions.map(action => <div key={action.title} className="action-note">
      <strong>{action.title}</strong><p>{action.reason}</p>
    </div>)}
  </Panel>
}

function relation(item: Affected) {
  if (item.is_root) return 'Root'
  if (item.is_direct && item.is_indirect) return 'Direct + indirect'
  return item.is_direct ? 'Direct' : 'Indirect'
}

export default function Simulator({ data, result, scenario, onScenario, onResult }: {
  data: WorkspaceData; result: Simulation | null; scenario: Scenario
  onScenario: (scenario: Scenario) => void; onResult: (result: Simulation | null) => void
}) {
  const root = useRef<HTMLDivElement>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [selected, setSelected] = useState('')
  const [query, setQuery] = useState('')
  const [risk, setRisk] = useState<Risk | ''>('')
  const [relationFilter, setRelationFilter] = useState('')
  const [sort, setSort] = useState<'risk' | 'distance' | 'name'>('risk')
  const [showUnexposed, setShowUnexposed] = useState(false)
  const inspector = useRef<HTMLDivElement>(null)
  const names = useMemo(() => new Map(data.topology.components.map(item => [item.component_id, item.name])), [data.topology.components])

  useGSAP(() => {
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('.simulation-welcome .network-art, .result-lead, .result-stats', {
        y: 12, opacity: 0, duration: .45, stagger: .08, ease: 'power2.out',
      })
    })
    return () => media.revert()
  }, { scope: root, dependencies: [result?.simulation_id], revertOnUpdate: true })

  async function run(event: FormEvent) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const response = await api.simulate(scenario)
      if (response.dataset_version !== data.topology.dataset_version) {
        throw new Error('The active workbook changed. Reload the workspace and run again.')
      }
      onResult(response)
      setSelected(response.affected_components.find(item => !item.is_root)?.component_id || scenario.component_id)
      setRisk(''); setQuery(''); setRelationFilter('')
    } catch (failure) {
      setError(errorMessage(failure))
    } finally {
      setBusy(false)
    }
  }

  function reset() {
    onScenario(blankScenario)
    onResult(null)
    setSelected(''); setError(''); setQuery(''); setRisk(''); setRelationFilter(''); setShowUnexposed(false); setSort('risk')
  }

  const selectedItem = result?.affected_components.find(item => item.component_id === selected)
    || result?.affected_components.find(item => !item.is_root) || result?.affected_components[0]
  const rows = result?.affected_components.filter(item =>
    (!risk || risk === item.risk) &&
    (!relationFilter || relationFilter === 'Root' && item.is_root || relationFilter === 'Direct' && item.is_direct ||
      relationFilter === 'Indirect' && item.is_indirect) &&
    `${item.component_name} ${item.component_id} ${item.owner || ''} ${item.domain}`.toLowerCase().includes(query.toLowerCase().trim())
  ).sort((a, b) => Number(b.is_root) - Number(a.is_root) ||
    (sort === 'name' ? a.component_name.localeCompare(b.component_name) :
      sort === 'distance' ? a.minimum_hop_distance - b.minimum_hop_distance : riskOrder[b.risk] - riskOrder[a.risk])) || []
  const pendingChanges = result && (result.root_component.component_id !== scenario.component_id ||
    result.change_type !== scenario.change_type || result.urgency !== scenario.urgency || result.description !== scenario.description)
  const graphEdges = result && showUnexposed ? data.topology.dependencies.filter(edge =>
    result.affected_edges.some(exposed => exposed.edge_id === edge.edge_id) ||
    result.unaffected_components.some(item => [edge.provider_id, edge.consumer_id].includes(item.component_id))
  ) : result?.affected_edges || []

  return <div ref={root} className="simulation-view">
    <PageTitle title="Understand the impact." subtitle="Choose a change. Trace its dependencies. Plan what comes next." />
    <div className="work-split">
      <Panel title="Configure change" subtitle="Start from a practice case or define your own." className="form-panel">
        <form className="form-stack" onSubmit={event => void run(event)}>
          <ScenarioFields data={data} id="sim-component-list" scenario={scenario} onChange={onScenario} />
          <button type="submit" className="button primary wide" disabled={busy || !scenario.component_id}><Play size={16} />{busy ? 'Running simulation…' : 'Run simulation'}</button>
          <button type="button" className="button ghost wide" disabled={busy} onClick={reset}><RotateCcw size={16} />Reset simulation</button>
          {error && <ErrorNote message={error} />}
        </form>
      </Panel>
      <div className="stack">
        {busy && !result ? <Loading label="Tracing eligible dependency paths" /> : result ? <>
          <div className="result-lead" role="status">
            <div><h2>Exposure results</h2><p>{result.root_component.name} · {result.change_type} · {result.execution_time_ms} ms</p></div>
            <div className="button-row">
              <a className="button secondary small" download href={`/api/simulations/${result.simulation_id}/export?format=csv`}><Download size={15} />CSV</a>
              <a className="button secondary small" download href={`/api/simulations/${result.simulation_id}/export?format=json`}><Download size={15} />JSON</a>
              <a className="button secondary small" href="#report">Impact report</a>
              <a className="button secondary small" href="#mitigation"><FlaskConical size={15} />Test mitigation</a>
            </div>
          </div>
          {pendingChanges && <p className="notice">These results reflect the previous run. Run the edited scenario to refresh them.</p>}
          <StatBand entries={metrics.slice(0, 4).map(([key, label]) => [label, result.summary[key]])} className="result-stats" />
          <StatBand entries={metrics.slice(4).map(([key, label]) => [label, result.summary[key]])} className="secondary-stats" />
          <Panel title="Dependency impact graph" subtitle="Select an exposed node to highlight its strongest path." className="graph-panel sim-graph"
            actions={<label className="check-label"><input type="checkbox" checked={showUnexposed} onChange={event => setShowUnexposed(event.target.checked)} />Show unexposed</label>}>
            <DependencyGraph components={data.topology.components} dependencies={graphEdges} affected={result.affected_components}
              layout="hops" selected={selectedItem?.component_id} onSelect={id => {
                if (result.affected_components.some(item => item.component_id === id)) setSelected(id)
              }} showUnexposed={showUnexposed} />
          </Panel>
          {result.summary.downstream === 0 && <p className="notice">No downstream components are exposed. The root is included in benchmark output.</p>}
          {result.summary.uncertain > 0 && <p className="notice">Uncertain paths contain unknown strength or incomplete evidence. Review and verify them before sign-off.</p>}
          <Panel title="Affected components" subtitle={`${result.summary.exposed} including the changed root`}>
            <div className="table-filters">
              <Field title="Search results"><span className="search-input"><Search size={15} /><input type="search" value={query}
                onChange={event => setQuery(event.target.value)} placeholder="Name, ID, domain or owner" /></span></Field>
              <Field title="Risk"><select value={risk} onChange={event => setRisk(event.target.value as Risk | '')}>
                <option value="">All risks</option><option>High</option><option>Degraded</option><option>Uncertain</option>
              </select></Field>
              <Field title="Exposure"><select value={relationFilter} onChange={event => setRelationFilter(event.target.value)}>
                <option value="">Any exposure</option><option>Root</option><option>Direct</option><option>Indirect</option>
              </select></Field>
              <Field title="Sort by"><select value={sort} onChange={event => setSort(event.target.value as typeof sort)}>
                <option value="risk">Risk</option><option value="distance">Minimum hops</option><option value="name">Name</option>
              </select></Field>
            </div>
            {rows.length ? <div className="table-scroll table-tall"><table><caption className="sr-only">Affected infrastructure components</caption>
              <thead><tr><th>Component</th><th>Risk</th><th>Exposure</th><th>Min. hops</th><th>Criticality</th></tr></thead>
              <tbody>{rows.map(item => <tr key={item.component_id} className={item.component_id === selectedItem?.component_id ? 'selected-row' : ''}>
                <td><button type="button" className="table-select" aria-pressed={item.component_id === selectedItem?.component_id} onClick={() => {
                  setSelected(item.component_id)
                  inspector.current?.scrollIntoView({ block: 'start', behavior: 'instant' })
                  inspector.current?.focus({ preventScroll: true })
                }}><strong>{item.component_name}</strong><small>{item.component_id} · {item.domain}</small></button></td>
                <td><RiskBadge risk={item.risk} root={item.is_root} /></td><td>{relation(item)}</td><td>{item.minimum_hop_distance}</td><td>{item.criticality}</td>
              </tr>)}</tbody></table></div> : <Empty title="No matching components">Adjust the result filters.</Empty>}
          </Panel>
          {selectedItem && <div ref={inspector} tabIndex={-1} className="inspector-anchor"><PathInspector item={selectedItem} names={names} /></div>}
          <Panel title="Engineering action plan" subtitle="Tasks grouped by owner and ranked by exposure, criticality, evidence, and fan-out.">
            <div className="details-list">{Object.entries(result.action_plan).map(([owner, actions]) => <details key={owner}>
              <summary>{owner} · {actions.length} {actions.length === 1 ? 'task' : 'tasks'} <ArrowDown size={15} /></summary>
              <ol>{actions.map(action => <li key={action.component_id}><strong>{action.component_id} · {action.title}</strong><p>{action.reason}</p></li>)}</ol>
            </details>)}</div>
          </Panel>
        </> : <section className="simulation-welcome" aria-label="Get started with a simulation">
          <div className="simulation-illustration"><NetworkArt compact /><span>Illustration · your results appear after a run</span></div>
          <h2>A change starts here.</h2>
          <p>See how one component can affect the rest. Choose a practice case or configure your own change.</p>
          <div className="practice-shortcuts">
            {['CH013', 'CH001'].map(id => data.practices.find(item => item.change_id === id)).filter(item => item !== undefined).map(practice =>
              <button type="button" key={practice.change_id} onClick={() => onScenario(scenarioFromPractice(practice))}>
                <span className="practice-code">{practice.change_id}</span><span><strong>{names.get(practice.component_id) || practice.component_id}</strong><small>{practice.change_type} · {practice.urgency}</small></span><ArrowRight size={18} />
              </button>)}
          </div>
          <div className="simulation-steps"><span>Configure a change</span><ArrowRight size={14} /><span>Inspect exposure</span><ArrowRight size={14} /><span>Test a mitigation</span></div>
        </section>}
      </div>
    </div>
  </div>
}
