import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { PageTitle, Field } from '../components/ui'
import { scenarioFromPractice } from '../api'
import { useBenchmarkSession } from '../workspace/BenchmarkSession'
import type { WorkspaceData } from '../types'
export default function Changes({ data }: { data: WorkspaceData }) {
  const { setScenario } = useBenchmarkSession()
  const [query, setQuery] = useState('')
  const [type, setType] = useState('')
  const [urgency, setUrgency] = useState('')
  const [sort, setSort] = useState('id')
  const [page, setPage] = useState(0)
  const names = new Map(data.topology.components.map(item => [item.component_id, item.name]))
  const rows = data.practices.filter(item => (!type || item.change_type === type) && (!urgency || item.urgency === urgency) && `${item.change_id} ${item.component_id} ${names.get(item.component_id)} ${item.description}`.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => sort === 'component' ? a.component_id.localeCompare(b.component_id) || a.change_id.localeCompare(b.change_id) : a.change_id.localeCompare(b.change_id))
  const count = Math.max(1, Math.ceil(rows.length / 10))
  const current = Math.min(page, count - 1)
  return <>
    <PageTitle title="Choose the change to explore." subtitle="Released practice scenarios from the workbook. These are benchmark inputs, not connected GitHub pull requests." />
    <div className="filter-bar change-filters">
      <Field title="Search practice changes"><input type="search" value={query} onChange={e => { setQuery(e.target.value); setPage(0) }} placeholder="ID, component or description" /></Field>
      <Field title="Filter change type"><select value={type} onChange={e => { setType(e.target.value); setPage(0) }}><option value="">All change types</option>{data.summary.change_types.map(value => <option key={value}>{value}</option>)}</select></Field>
      <Field title="Filter urgency"><select value={urgency} onChange={e => { setUrgency(e.target.value); setPage(0) }}><option value="">All urgencies</option>{data.summary.urgencies.map(value => <option key={value}>{value}</option>)}</select></Field>
      <Field title="Sort changes"><select value={sort} onChange={e => { setSort(e.target.value); setPage(0) }}><option value="id">Change ID</option><option value="component">Component ID</option></select></Field>
    </div>
    <div className="table-scroll"><table><caption className="sr-only">Practice change catalog</caption><thead><tr><th>Change</th><th>Component</th><th>Operation</th><th>Urgency</th><th>Action</th></tr></thead><tbody>{rows.slice(current * 10, (current + 1) * 10).map(item => <tr key={item.change_id}><th scope="row">{item.change_id}</th><td><strong>{names.get(item.component_id)}</strong><small>{item.component_id}</small></td><td>{item.change_type}</td><td>{item.urgency}</td><td><button className="button secondary small" type="button" aria-label={`Configure ${item.change_id}`} onClick={() => { setScenario(scenarioFromPractice(item)); location.hash = 'simulator' }}>Configure<ArrowRight size={14} /></button></td></tr>)}</tbody></table></div>
    {!rows.length && <p className="scope-note">No scenarios match these filters.</p>}
    <nav className="pagination" aria-label="Change catalog pages"><span>{rows.length} scenarios · Page {current + 1} of {count}</span><button className="button secondary small" disabled={!current} onClick={() => setPage(current - 1)}>Previous</button><button className="button secondary small" disabled={current + 1 === count} onClick={() => setPage(current + 1)}>Next</button></nav>
  </>
}
