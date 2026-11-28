import { Download, Printer } from 'lucide-react'
import { Empty, Field, PageTitle, Panel, RiskBadge, StatBand } from '../components/ui'
import { useBenchmarkSession } from '../workspace/BenchmarkSession'
import type { WorkspaceData } from '../types'

export default function ImpactReport({ data }: { data: WorkspaceData }) {
  const { result: selected, recent, setResult } = useBenchmarkSession()
  const records = recent.filter(item => item.result.dataset_version === data.topology.dataset_version)
  const result = selected?.dataset_version === data.topology.dataset_version ? selected : null
  const receivedAt = records.find(item => item.result.simulation_id === result?.simulation_id)?.receivedAt
  const downstream = result?.affected_components.filter(item => !item.is_root) || []
  const owners = [...new Set(downstream.map(item => item.owner || 'Unassigned'))].sort()
  return <div className="impact-report">
    <PageTitle title="Review the exposure." subtitle="A decision-oriented view of the same simulation, its supporting evidence, and owner-specific actions." />
    <div className="report-toolbar">
      <Field title="Session analysis"><select value={result?.simulation_id || ''} onChange={event => { const item = records.find(item => item.result.simulation_id === event.target.value); if (item) setResult(item.result) }}><option value="" disabled>Select a completed analysis</option>{records.map(({ result: item }) => <option key={item.simulation_id} value={item.simulation_id}>{item.root_component.component_id} · {item.change_type} · {item.simulation_id.slice(0, 8)}</option>)}</select></Field>
      {result && <div className="button-row"><button className="button secondary small" onClick={() => window.print()}><Printer size={15} />Print report</button><a className="button secondary small" download href={`/api/simulations/${result.simulation_id}/export?format=csv`}><Download size={15} />CSV</a><a className="button secondary small" download href={`/api/simulations/${result.simulation_id}/export?format=json`}><Download size={15} />JSON</a></div>}
    </div>
    {!result ? <Empty title="Start with a completed simulation">Run a change to build this report. <a className="text-link" href="#simulator">Open simulator</a></Empty> : <>
      <p className="report-scope">Modeled exposure is not confirmed runtime failure. Downstream counts exclude the changed root. Direct and indirect exposure can overlap.</p>
      <StatBand className="result-stats" entries={[[ 'Downstream exposed', result.summary.downstream ], ['High', result.summary.high], ['Degraded', result.summary.degraded], ['Uncertain', result.summary.uncertain]]} />
      <div className="report-grid">
        <section><h2>What changed?</h2><dl className="key-values"><div><dt>Component</dt><dd>{result.root_component.name} · {result.root_component.component_id}</dd></div><div><dt>Operation</dt><dd>{result.change_type}</dd></div><div><dt>Urgency</dt><dd>{result.urgency}</dd></div><div><dt>Description</dt><dd>{result.description || 'Not provided'}</dd></div><div><dt>Received in browser</dt><dd>{receivedAt ? new Date(receivedAt).toLocaleString() : 'Not recorded'}</dd></div><div><dt>Engine</dt><dd>{result.engine_version}</dd></div><div><dt>Dataset version</dt><dd><code>{result.dataset_version}</code></dd></div></dl>
          <h2>What needs attention?</h2><p>{result.summary.tier_zero} Tier 0 downstream components are exposed across {result.summary.domains} domains. {result.summary.uncertain} downstream components have an Uncertain classification.</p>
          <a href="#mitigation" className="button primary">Compare a mitigation</a>
        </section>
        <section><h2>Affected ownership</h2><p className="scope-note">Technical owners from the workbook, not assigned reviewers or business-impact estimates.</p><div className="table-scroll"><table><caption className="sr-only">Downstream exposure by owner</caption><thead><tr><th>Owner</th><th>High</th><th>Degraded</th><th>Uncertain</th><th>Total</th></tr></thead><tbody>{owners.map(owner => {
          const items = downstream.filter(item => (item.owner || 'Unassigned') === owner)
          return <tr key={owner}><th scope="row">{owner}</th>{['High', 'Degraded', 'Uncertain'].map(risk => <td key={risk}>{items.filter(item => item.risk === risk).length}</td>)}<td>{items.length}</td></tr>
        })}</tbody></table></div>{!owners.length && <p className="scope-note">No downstream owners are exposed by this scenario.</p>}</section>
      </div>
      <Panel title="Evidence and explanations" subtitle="The backend's strongest path and rule explanation for each affected component, including the root.">
        <div className="details-list report-evidence">{result.affected_components.map(item => <details key={item.component_id}><summary><span>{item.component_name} · {item.component_id}</span><RiskBadge risk={item.risk} root={item.is_root} /></summary><p>{item.explanation}</p><p className="scope-note">Path: {item.strongest_path.join(' → ')} · Rules: {item.rule_ids.join(', ')} · Minimum hops: {item.minimum_hop_distance}</p>{item.evidence_summary.length > 0 && <ul className="list">{item.evidence_summary.map(step => <li key={step.edge.edge_id}>{step.edge.edge_id} · {step.edge.provider_id} → {step.edge.consumer_id} · {step.edge.contract_type} · {step.edge.strength} · {step.edge.evidence} · {step.telemetry?.observation_count || 0} historical observations</li>)}</ul>}</details>)}</div>
      </Panel>
      <Panel title="Preventive actions by owner" subtitle="Recommendations returned by the simulation engine. Validate the assumptions before rollout."><div className="details-list">{Object.entries(result.action_plan).map(([owner, actions]) => <details key={owner}><summary>{owner} · {actions.length} actions</summary><ol className="list">{actions.map(action => <li key={`${action.component_id}-${action.title}`}><strong>{action.component_id} · {action.title}</strong><p>{action.reason}</p></li>)}</ol></details>)}</div></Panel>
      <Panel title="Assumptions and warnings"><ul className="list">{[...result.assumptions, ...result.warnings].map((note, index) => <li key={index}>{note}</li>)}</ul>{!result.assumptions.length && !result.warnings.length && <p className="scope-note">No additional warnings were returned. This does not establish complete dependency coverage.</p>}</Panel>
    </>}
    <p className="report-limit">Reports here are retained only for this browser session. Exports use the backend's bounded recent-result cache and may expire. Approval decisions, comments, shared report history and business-operation mappings require backend support.</p>
  </div>
}
