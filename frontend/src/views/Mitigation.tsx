import { useState } from 'react'
import { FlaskConical, GitCompareArrows, Plus, X } from 'lucide-react'
import { api, errorMessage } from '../api'
import DependencyGraph from '../components/DependencyGraph'
import ScenarioFields, { blankScenario } from '../components/ScenarioFields'
import { Empty, ErrorNote, Field, PageTitle, Panel, RiskBadge, riskOrder, StatBand } from '../components/ui'
import type { Comparison, Counts, Edit, MitigationRank, Scenario, Simulation, WorkspaceData } from '../types'

const editLabels: Record<Edit['kind'], string> = {
  isolate: 'Isolate a dependency', soften: 'Model a soft fallback', evidence: 'Correct declared evidence',
  add: 'Add a proposed fallback', compatible: 'Preserve backward compatibility',
}

function editLabel(edit: Edit) {
  if (edit.kind === 'add') return `${editLabels.add} · ${edit.dependency.edge_id}`
  if (edit.kind === 'compatible') return editLabels.compatible
  return `${editLabels[edit.kind]} · ${edit.edge_id}${edit.kind === 'evidence' ? ` to ${edit.evidence}` : ''}`
}

const compared: [keyof Counts, string][] = [['high', 'High'], ['degraded', 'Degraded'], ['uncertain', 'Uncertain'],
  ['tier_zero', 'Tier 0 downstream'], ['downstream', 'Total downstream']]

function scenarioOf(result: Simulation | null): Scenario {
  return result ? { component_id: result.root_component.component_id, change_type: result.change_type,
    urgency: result.urgency, description: result.description } : blankScenario
}

export default function Mitigation({ data, last }: { data: WorkspaceData; last: Simulation | null }) {
  const [graphSelection, setGraphSelection] = useState('')
  const [scenario, setScenario] = useState(() => scenarioOf(last))
  const [second, setSecond] = useState(() => scenarioOf(last))
  const [mode, setMode] = useState<'edits' | 'scenario'>('edits')
  const [kind, setKind] = useState<Edit['kind']>('isolate')
  const [edgeId, setEdgeId] = useState('')
  const [evidence, setEvidence] = useState<'Observed' | 'Confirmed' | 'Inferred'>('Observed')
  const [fallback, setFallback] = useState({ consumer_id: '', provider_id: '', contract_type: 'API' })
  const [edits, setEdits] = useState<Edit[]>([])
  const [result, setResult] = useState<Comparison>()
  const [ranking, setRanking] = useState<MitigationRank[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const scenarioEdges = data.topology.dependencies.filter(edge => kind !== 'soften' || edge.strength === 'Hard')
    .sort((a, b) => Number(b.provider_id === scenario.component_id) - Number(a.provider_id === scenario.component_id)
      || a.edge_id.localeCompare(b.edge_id))
  const eligibleEdge = scenarioEdges.some(edge => edge.edge_id === edgeId)
  const canAdd = edits.length < 20 && (kind === 'compatible' ? scenario.change_type !== 'Unavailable' && !edits.some(edit => edit.kind === kind)
    : kind === 'add' ? fallback.consumer_id && fallback.provider_id && fallback.consumer_id !== fallback.provider_id : eligibleEdge)
  function invalidate() { setResult(undefined); setRanking([]); setError('') }
  function add() {
    if (!canAdd) return
    let edit: Edit
    if (kind === 'compatible') edit = { kind }
    else if (kind === 'evidence') edit = { kind, edge_id: edgeId, evidence }
    else if (kind === 'add') {
      const used = new Set([...data.topology.dependencies.map(edge => edge.edge_id),
        ...edits.flatMap(item => item.kind === 'add' ? [item.dependency.edge_id] : [])])
      let id = 1
      while (used.has(`sandbox-${id}`)) id += 1
      edit = { kind, dependency: { ...fallback, edge_id: `sandbox-${id}`, strength: 'Soft', evidence: 'Inferred' } }
    } else edit = { kind, edge_id: edgeId }
    setEdits([...edits, edit])
    invalidate()
  }

  async function run(rank = false) {
    setError('')
    setBusy(true)
    try {
      if (rank) {
        const options = await api.rank(scenario, edits)
        if (options.some(option => option.dataset_version !== data.topology.dataset_version)) {
          throw new Error('The active workbook changed. Reload the workspace and compare again.')
        }
        setRanking(options)
      } else {
        const comparison = mode === 'edits' ? await api.mitigate(scenario, edits) : await api.compare(scenario, second)
        if (comparison.original.dataset_version !== data.topology.dataset_version) {
          throw new Error('The active workbook changed. Reload the workspace and compare again.')
        }
        setResult(comparison)
      }
    } catch (failure) {
      setError(errorMessage(failure))
    } finally {
      setBusy(false)
    }
  }

  const names = new Map(data.topology.components.map(item => [item.component_id, item.name]))
  const reduced = result?.changes.filter(change => riskOrder[change.after] < riskOrder[change.before]).length || 0
  const newly = result?.changes.filter(change => change.before === 'Unexposed').length || 0
  return <>
    <PageTitle title="Mitigation Lab" subtitle="Compare the original change with a hypothetical topology or an alternate scenario." />
    <div className="notice sandbox"><FlaskConical size={19} /><strong>Sandbox mode</strong><span>Changes here apply to a temporary simulation variant.</span></div>
    <div className="work-split lab-split">
      <div className="stack">
        <Panel title="Scenario configuration" className="form-panel">
          <fieldset disabled={busy} className="form-stack">
            <legend className="sr-only">Original scenario</legend>
            <ScenarioFields data={data} scenario={scenario} id="lab-base" showDescription={false}
              onChange={value => { setScenario(value); invalidate() }} />
            <Field title="Comparison mode"><select value={mode} onChange={event => { setMode(event.target.value as typeof mode); invalidate() }}>
              <option value="edits">Topology sandbox</option><option value="scenario">Alternate scenario</option>
            </select></Field>
          </fieldset>
        </Panel>
        <Panel title={mode === 'edits' ? 'Action editor' : 'Alternate scenario'} className="form-panel">
          <fieldset disabled={busy} className="form-stack">
            <legend className="sr-only">{mode === 'edits' ? 'Sandbox actions' : 'Alternate scenario fields'}</legend>
            {mode === 'edits' ? <>
              <Field title="Hypothetical action"><select value={kind} onChange={event => setKind(event.target.value as Edit['kind'])}>
                {Object.entries(editLabels).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
              </select></Field>
              {(kind === 'soften' || kind === 'isolate' || kind === 'evidence') && <Field title="Dependency edge">
                <select value={eligibleEdge ? edgeId : ''} onChange={event => setEdgeId(event.target.value)}>
                  <option value="">Choose an edge</option>{scenarioEdges.map(edge => <option value={edge.edge_id} key={edge.edge_id}>
                    {edge.edge_id} · {edge.provider_id} → {edge.consumer_id} · {edge.strength}
                  </option>)}
                </select>
              </Field>}
              {kind === 'evidence' && <Field title="Assumed evidence"><select value={evidence} onChange={event => setEvidence(event.target.value as typeof evidence)}>
                <option>Observed</option><option>Confirmed</option><option>Inferred</option>
              </select></Field>}
              {kind === 'add' && <>
                {(['consumer_id', 'provider_id'] as const).map(field => <Field title={field === 'consumer_id' ? 'Fallback consumer' : 'Fallback provider'} key={field}>
                  <select value={fallback[field]} onChange={event => setFallback({ ...fallback, [field]: event.target.value })}>
                    <option value="">Choose a component</option>{data.topology.components.map(item =>
                      <option value={item.component_id} key={item.component_id}>{item.component_id} · {item.name}</option>)}
                  </select></Field>)}
                <Field title="Fallback contract" hint="The proposed relationship starts as Soft with Inferred evidence.">
                  <select value={fallback.contract_type} onChange={event => setFallback({ ...fallback, contract_type: event.target.value })}>{['API', 'Data', 'Event', 'Auth'].map(x => <option key={x}>{x}</option>)}</select>
                </Field>
              </>}
              {kind === 'compatible' && <p className="muted">{scenario.change_type === 'Unavailable' ?
                'Backward compatibility applies to contract changes. Choose a topology action for service unavailability.' :
                'The variant assumes current clients can continue using their existing contract.'}</p>}
              <button type="button" className="button secondary" disabled={!canAdd} onClick={add}><Plus size={16} />Add action</button>
              {edits.length ? <ul className="edit-list">{edits.map((edit, index) => <li key={`${editLabel(edit)}-${index}`}>
                <span>{editLabel(edit)}</span><button type="button" className="icon-button" aria-label={`Remove action ${index + 1}`}
                  onClick={() => { setEdits(edits.filter((_, i) => i !== index)); invalidate() }}><X size={16} /></button>
              </li>)}</ul> : <p className="muted">Add an action to recompute exposure.</p>}
            </> : <ScenarioFields data={data} scenario={second} id="lab-alternate" showDescription={false}
              onChange={value => { setSecond(value); invalidate() }} />}
          </fieldset>
          <div className="button-row">
            <button type="button" className="button primary wide" disabled={busy || !scenario.component_id ||
              (mode === 'edits' ? !edits.length : !second.component_id)} onClick={() => void run()}>
              <GitCompareArrows size={17} />{busy ? 'Computing…' : 'Run comparison'}
            </button>
            {mode === 'edits' && edits.length > 1 && <button type="button" className="button secondary wide" onClick={() => void run(true)}
              disabled={busy || !scenario.component_id}>Rank individual actions</button>}
          </div>
          {error && <ErrorNote message={error} />}
        </Panel>
      </div>
      <div className="stack">
        {result ? <>
          <Panel title="Impact comparison" subtitle="All severity and Tier 0 counts describe downstream components.">
            <div className="table-scroll"><table><caption className="sr-only">Comparison of original and variant downstream impact</caption>
              <thead><tr><th>Impact category</th><th>Original</th><th>Variant</th><th>Change</th></tr></thead>
              <tbody>{compared.map(([key, label]) => {
                const before = result.original.summary[key]
                const after = result.variant.summary[key]
                const diff = after - before
                return <tr key={key}><th scope="row">{label}</th><td>{before}</td><td className="variant-cell">{after}</td>
                  <td>{diff === 0 ? 'No change' : diff < 0 ? `${Math.abs(diff)} fewer` : `${diff} more`}</td></tr>
              })}</tbody></table></div>
            <StatBand className="lab-stats" entries={[[ 'Reduced exposure', reduced ], [ 'Newly exposed', newly ], ['Changed edges', result.changed_edges.length]]} />
          </Panel>
          {result.assumptions.length > 0 && <Panel title="Sandbox assumptions"><ul className="list">
            {result.assumptions.map((value, index) => <li key={index}>{value}</li>)}
          </ul></Panel>}
          <details className="comparison-graphs"><summary>Compare dependency graphs</summary>
            <Panel title="Original exposure graph" className="graph-panel">
              <DependencyGraph components={data.topology.components} dependencies={result.original.affected_edges} affected={result.original.affected_components} selected={graphSelection} onSelect={setGraphSelection} layout="hops" />
            </Panel>
            <Panel title="Variant exposure graph" className="graph-panel">
              <DependencyGraph components={data.topology.components} dependencies={result.variant.affected_edges} affected={result.variant.affected_components} selected={graphSelection} onSelect={setGraphSelection} layout="hops" />
            </Panel>
            <p className="scope-note">Both graphs show the backend's recomputed exposure, not a production topology modification.</p>
          </details>
          <Panel title="Changed edges">
            {result.changed_edges.length ? <ul className="compact-list">{result.changed_edges.map(change => {
              const edge = change.after || change.before
              return <li key={change.edge_id}><div><strong>{change.edge_id} · {change.kind}</strong>
                <small>{edge?.provider_id} → {edge?.consumer_id} · {edge?.contract_type}</small></div>
                <span>{change.before ? `${change.before.strength} / ${change.before.evidence}` : 'Absent'} → {change.after ? `${change.after.strength} / ${change.after.evidence}` : 'Absent'}</span></li>
            })}</ul> : <p className="muted">No declared edges differ between these runs.</p>}
          </Panel>
          <Panel title="Downstream components with changed exposure">
            {result.changes.length ? <div className="table-scroll"><table><caption className="sr-only">Risk classification changes</caption>
              <thead><tr><th>Component</th><th>Criticality</th><th>Original</th><th>Variant</th><th>Effect</th></tr></thead>
              <tbody>{result.changes.map(item => <tr key={item.component_id}>
                <td><strong>{names.get(item.component_id) || item.component_name}</strong><small>{item.component_id}</small></td><td>{item.criticality}</td>
                <td><RiskBadge risk={item.before} /></td><td><RiskBadge risk={item.after} /></td>
                <td>{riskOrder[item.after] < riskOrder[item.before] ? 'Reduced' : item.before === 'Unexposed' ? 'New exposure' : 'Increased'}</td>
              </tr>)}</tbody></table></div> : <p className="muted">The edited scenario preserved every benchmark classification.</p>}
          </Panel>
        </> : !ranking.length && <Panel className="empty-work"><Empty title={busy ? 'Recomputing exposure' : 'Compare your options'}>
          Configure an original change and a sandbox action or alternate scenario.
        </Empty></Panel>}
        {ranking.length > 0 && <Panel title="Ranked individual actions" subtitle="Fewer High Tier 0, any Tier 0, High, then downstream exposures rank first.">
          <ol className="list">{ranking.map((option, index) => <li key={`${option.variant_id}-${index}`}>
            <strong>{option.assumptions.join(' ')}</strong><p>{option.summary.high} High · {option.summary.tier_zero} Tier 0 · {option.summary.downstream} downstream</p>
          </li>)}</ol>
        </Panel>}
      </div>
    </div>
  </>
}
