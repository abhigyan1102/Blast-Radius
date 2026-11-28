import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import DependencyGraph from '../components/DependencyGraph'
import { PageTitle, Panel, StatBand } from '../components/ui'
import { useBenchmarkSession } from '../workspace/BenchmarkSession'
import type { WorkspaceData } from '../types'
export default function Engineering({ data }: { data: WorkspaceData }) {
  const [selected, setSelected] = useState('')
  const { recent, setResult } = useBenchmarkSession()
  const records = recent.filter(item => item.result.dataset_version === data.topology.dataset_version)
  const node = data.topology.components.find(item => item.component_id === selected)
  return <div className="engineering-overview">
    <PageTitle title="Your dependency landscape." subtitle="Explore the declared topology, choose a change, and inspect its modeled exposure." />
    <StatBand entries={[[ 'Components', data.summary.components ], ['Dependencies', data.summary.dependencies], ['Practice changes', data.summary.practice_changes], ['Cycle groups', data.summary.cycles]]} />
    <div className="engineering-grid">
      <Panel title="Dependency graph" subtitle="Provider → consumer. Select a node to inspect its ownership." className="graph-panel">
        <DependencyGraph components={data.topology.components} dependencies={data.topology.dependencies} cycleIds={data.topology.cycles.flat()} selected={selected} onSelect={setSelected} />
      </Panel>
      <section className="engineering-actions"><h2>{node ? node.name : 'Make the next change clearer.'}</h2>
        {node && <dl className="key-values"><div><dt>Component</dt><dd>{node.component_id}</dd></div><div><dt>Owner</dt><dd>{node.owner || 'Unknown'}</dd></div><div><dt>Criticality</dt><dd>{node.criticality}</dd></div></dl>}
        <a href="#infrastructure">Explore infrastructure<ArrowRight size={18} /></a><a href="#changes">Choose a practice change<ArrowRight size={18} /></a><a href="#report">Review analysis results<ArrowRight size={18} /></a>
        <p className="scope-note">This view uses the participant workbook. Repository inventories are available in your personal workspace.</p>
      </section>
    </div>
    <Panel title="Recent analyses" subtitle="Up to 20 results from this browser session. Cleared on refresh or account change.">
      {records.length ? <div className="recent-analysis-list">{records.map(({ result, receivedAt }) => <button key={result.simulation_id} type="button" onClick={() => { setResult(result); location.hash = 'report' }}><span><strong>{result.root_component.name}</strong><small>{result.change_type} · Received {new Date(receivedAt).toLocaleTimeString()}</small></span><span>{result.summary.downstream} downstream<ArrowRight size={17} /></span></button>)}</div> : <p className="scope-note">Run a simulation to start this session.</p>}
    </Panel>
  </div>
}
