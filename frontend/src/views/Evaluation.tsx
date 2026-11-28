import { useState, type FormEvent } from 'react'
import { Download, Play } from 'lucide-react'
import { api, errorMessage } from '../api'
import ScenarioFields, { blankScenario } from '../components/ScenarioFields'
import { Empty, ErrorNote, Field, PageTitle, Panel, RiskBadge, StatBand } from '../components/ui'
import type { Batch, Scenario, WorkspaceData } from '../types'

function readCsv(text: string): string[][] {
  const rows: string[][] = []
  let record: string[] = []
  let value = ''
  let quoted = false
  let closed = false
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i]
    if (quoted) {
      if (char !== '"') value += char
      else if (text[i + 1] === '"') { value += '"'; i += 1 }
      else { quoted = false; closed = true }
      continue
    }
    if (closed && ![',', '\n', '\r'].includes(char)) throw new Error('Unexpected text after a quoted CSV cell.')
    if (char === '"') {
      if (value) throw new Error('A CSV quote must start at the beginning of a cell.')
      quoted = true
    } else if (char === ',' || char === '\n' || char === '\r') {
      record.push(value)
      value = ''
      closed = false
      if (char === ',') continue
      if (char === '\r' && text[i + 1] === '\n') i += 1
      rows.push(record)
      record = []
    } else value += char
  }
  if (quoted) throw new Error('The CSV contains an unterminated quoted cell.')
  if (record.length || value || closed) rows.push([...record, value])
  return rows.filter(row => row.some(cell => cell.trim()))
}

function csvScenarios(text: string) {
  const [header, ...rows] = readCsv(text)
  if (!header) throw new Error('CSV is empty.')
  const headers = header.map(label => label.trim().toLowerCase())
  if (new Set(headers).size !== headers.length) throw new Error('CSV headers must be unique.')
  if (!headers.includes('component_id') || !headers.includes('change_type')) {
    throw new Error('CSV headers must include component_id and change_type.')
  }
  return rows.map((row, i) => {
    if (row.length !== headers.length) throw new Error(`CSV record ${i + 1} has an unexpected number of fields.`)
    return Object.fromEntries(headers.map((label, j) => [label, row[j]]))
  })
}

function validateRows(items: unknown, data: WorkspaceData): Scenario[] {
  if (!Array.isArray(items) || !items.length || items.length > 100) throw new Error('Import between 1 and 100 change records.')
  return items.map((value, i) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`Record ${i + 1} must be a change object.`)
    const row = value as Record<string, unknown>
    const text = (key: string) => typeof row[key] === 'string' ? row[key].trim() : ''
    const component = text('component_id')
    const change = data.summary.change_types.find(type => type.toLowerCase() === text('change_type').toLowerCase())
    const urgency = data.summary.urgencies.find(type => type.toLowerCase() === (text('urgency') || 'Planned').toLowerCase())
    const description = text('description')
    if (!component || component.length > 100 || !change || !urgency || description.length > 500) {
      throw new Error(`Record ${i + 1} requires a component ID, a supported change type and valid optional urgency and description.`)
    }
    return { component_id: component, change_type: change, urgency, description }
  })
}

function csvCell(value: string | boolean) {
  const plain = String(value)
  const safe = /^[\s]*[=+\-@]/.test(plain) ? `'${plain}` : plain
  return `"${safe.replaceAll('"', '""')}"`
}

function save(result: Batch, format: 'csv' | 'json') {
  const content = format === 'json' ? JSON.stringify(result, null, 2) :
    ['scenario_id,component_id,risk,is_root', ...result.cases.flatMap(item => item.pairs.map(pair =>
      [item.scenario_id, pair.component_id, pair.risk, pair.is_root].map(csvCell).join(',')))].join('\r\n')
  const file = new Blob([content], { type: format === 'json' ? 'application/json' : 'text/csv' })
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = `blastradius-evaluation.${format}`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function Evaluation({ data }: { data: WorkspaceData }) {
  const [scenario, setScenario] = useState<Scenario>(blankScenario)
  const [include, setInclude] = useState(false)
  const [imported, setImported] = useState<Scenario[]>([])
  const [reading, setReading] = useState(false)
  const [result, setResult] = useState<Batch>()
  const [selected, setSelected] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const chosen = result?.cases.find(item => item.scenario_id === selected)

  async function read(file: File | undefined) {
    setImported([])
    setError('')
    if (!file) return
    setReading(true)
    try {
      if (file.size > 120 * 1024) throw new Error('Import file must be 120 KiB or smaller.')
      const raw = (await file.text()).replace(/^\uFEFF/, '')
      const text = file.name.toLowerCase()
      if (!text.endsWith('.json') && !text.endsWith('.csv')) throw new Error('Choose a CSV or JSON change file.')
      const value = text.endsWith('.csv') ? csvScenarios(raw) : JSON.parse(raw)
      setImported(validateRows(value, data))
    } catch (failure) {
      setError(errorMessage(failure))
    } finally {
      setReading(false)
    }
  }

  async function run(event: FormEvent, allPractice = include) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      const cases = [...imported, ...(scenario.component_id.trim() ? [{ ...scenario, component_id: scenario.component_id.trim() }] : [])]
      if (cases.length > 100) throw new Error('A batch may include up to 100 custom changes.')
      const response = await api.batch(allPractice, cases)
      if (response.dataset_version !== data.topology.dataset_version) {
        throw new Error('The active workbook changed. Reload the workspace and evaluate again.')
      }
      setResult(response)
      setSelected(response.cases.find(item => !item.error)?.scenario_id || response.cases[0]?.scenario_id)
    } catch (failure) {
      setError(errorMessage(failure))
    } finally {
      setBusy(false)
    }
  }

  return <>
    <PageTitle title="Evaluation" subtitle="Run practice or unseen changes and inspect the exact component–risk pairs." />
    <div className="work-split eval-split">
      <Panel title="Benchmark inputs" className="form-panel">
        <form className="form-stack" onSubmit={event => void run(event)}>
          <ScenarioFields data={data} scenario={scenario} onChange={setScenario} id="evaluation-component" textId showDescription={false} />
          <label className="check-label"><input type="checkbox" checked={include} onChange={event => setInclude(event.target.checked)} />
            Include all {data.summary.practice_changes} practice changes</label>
          <Field title="Import unseen changes" hint="CSV or JSON array with component_id, change_type and optional urgency and description.">
            <input type="file" accept=".csv,.json,text/csv,application/json" disabled={busy || reading} onChange={event => void read(event.target.files?.[0])} />
          </Field>
          {imported.length > 0 && <p className="inline-status" role="status">{imported.length} custom change records ready.</p>}
          <button type="submit" className="button primary wide" disabled={busy || reading || !include && !scenario.component_id.trim() && !imported.length}>
            <Play size={16} />{busy ? 'Running batch…' : 'Run batch'}
          </button>
          {error && <ErrorNote message={error} />}
        </form>
      </Panel>
      <div className="stack">
        <Panel title="Benchmark results" subtitle="Practice runs measure execution and repeatability. Fixture tests measure correctness against known answers."
          actions={result && <div className="button-row">
            <button className="button secondary small" type="button" onClick={() => save(result, 'csv')}><Download size={15} />Export CSV</button>
            <button className="button secondary small" type="button" onClick={() => save(result, 'json')}><Download size={15} />Export JSON</button>
          </div>}>
          {result ? <>
            <StatBand className="evaluation-stats" entries={[[ 'Completed', result.completed ], [ 'Validation failures', result.failed ],
              ['Deterministic', result.deterministic], ['Batch elapsed', `${result.elapsed_ms} ms`]]} />
            <div className="table-scroll table-tall"><table><caption className="sr-only">Scenario execution results</caption>
              <thead><tr><th>Scenario</th><th>Downstream</th><th>Elapsed</th><th>Result</th></tr></thead>
              <tbody>{result.cases.map(item => <tr key={item.scenario_id} className={item.scenario_id === selected ? 'selected-row' : ''}>
                <td><button type="button" className="table-select" aria-pressed={item.scenario_id === selected} onClick={() => setSelected(item.scenario_id)}>
                  <strong>{item.scenario_id}</strong><small>{item.scenario.component_id} · {item.scenario.change_type}</small></button></td>
                <td>{item.summary?.downstream ?? '—'}</td><td>{item.execution_time_ms === null ? '—' : `${item.execution_time_ms} ms`}</td>
                <td>{item.error ? 'Validation failed' : item.deterministic ? 'Repeated consistently' : 'Output differed'}</td>
              </tr>)}</tbody></table></div>
          </> : <Empty title={busy ? 'Running scenarios' : 'No benchmark runs yet'}>Choose inputs to see execution results and export benchmark pairs.</Empty>}
        </Panel>
        {chosen && <Panel title="Component–risk pairs" subtitle={chosen.scenario_id}>
          {chosen.error ? <ErrorNote message={chosen.error} /> : <div className="table-scroll table-tall"><table>
            <caption className="sr-only">Component and risk output pairs</caption><thead><tr><th>Component ID</th><th>Risk</th><th>Role</th></tr></thead>
            <tbody>{chosen.pairs.map(item => <tr key={item.component_id}>
              <td>{item.component_id}</td><td><RiskBadge risk={item.risk} root={item.is_root} /></td><td>{item.is_root ? 'Changed root' : 'Downstream'}</td>
            </tr>)}</tbody>
          </table></div>}
        </Panel>}
      </div>
    </div>
  </>
}
