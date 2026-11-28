import { useState } from 'react'
import { CheckCircle2, ChevronDown, FileUp, Layers3 } from 'lucide-react'
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api, errorMessage } from '../api'
import type { WorkspaceData } from '../types'
import { ErrorNote, Field, Jump, PageTitle, Panel, StatBand } from '../components/ui'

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
  const [file, setFile] = useState<File>()
  const [validation, setValidation] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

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

  return <div className="overview">
    <div className="dataset-heading"><PageTitle title="Benchmark dataset" subtitle="Inspect the participant workbook and validate a compatible snapshot." /><Jump to="#simulator">Run a simulation</Jump></div>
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
    <details className="panel import-panel">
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
}
