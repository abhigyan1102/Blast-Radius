import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts'
import { api, errorMessage } from '../api'
import { Empty, ErrorNote, Field, latency, Loading, PageTitle, Panel, StatBand } from '../components/ui'
import type { TelemetryPair, WorkspaceData } from '../types'

const pairId = (pair: TelemetryPair) => JSON.stringify([pair.consumer_id, pair.provider_id])

function observedAt(value: string | null) {
  return value ? new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata',
  }).format(new Date(value)) + ' IST' : '—'
}

export default function Evidence({ data }: { data: WorkspaceData }) {
  const [pairs, setPairs] = useState<TelemetryPair[]>()
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [query, setQuery] = useState('')
  const [coverage, setCoverage] = useState('')
  const [strength, setStrength] = useState('')
  const [evidence, setEvidence] = useState('')
  const [active, setActive] = useState('')
  const names = new Map(data.topology.components.map(component => [component.component_id, component.name]))

  useEffect(() => {
    const abort = new AbortController()
    api.telemetry(abort.signal, data.topology.dataset_version).then(setPairs).catch(failure => {
      if (!abort.signal.aborted) setError(errorMessage(failure))
    })
    return () => abort.abort()
  }, [attempt, data.topology.dataset_version])

  const pairItems = pairs?.filter(pair => `${pair.consumer_id} ${names.get(pair.consumer_id)} ${pair.provider_id} ${names.get(pair.provider_id)}`
    .toLowerCase().includes(query.trim().toLowerCase()) &&
    (!strength || pair.edges.some(edge => edge.strength === strength)) &&
    (!evidence || pair.edges.some(edge => edge.evidence === evidence)) &&
    (!coverage || (coverage === 'With telemetry' && pair.observation_count > 0) ||
      (coverage === 'Without telemetry' && pair.observation_count === 0) ||
      (coverage === 'Telemetry only' && !pair.edges.length))) || []
  const item = pairItems.find(pair => pairId(pair) === active) || pairItems[0]
  const summary = pairs ? {
    withHistory: pairs.filter(pair => pair.observation_count > 0).length,
    noHistory: pairs.filter(pair => pair.observation_count === 0).length,
    only: pairs.filter(pair => pair.edges.length === 0).length,
    timeouts: pairs.reduce((sum, pair) => sum + pair.timeout_observations, 0),
  } : null

  return <>
    <PageTitle title="Evidence Explorer" subtitle="Compare declared dependency evidence with recorded consumer–provider traffic." />
    {!pairs ? error ? <><ErrorNote message={error} /><button className="button secondary" type="button"
      onClick={() => { setError(''); setAttempt(attempt + 1) }}>Retry telemetry</button></> : <Loading label="Loading historical telemetry" /> : <>
      <div className="filter-bar evidence-filters">
        <Field title="Search pair"><span className="search-input"><Search size={17} /><input type="search" value={query}
          placeholder="Search consumer or provider" onChange={event => setQuery(event.target.value)} /></span></Field>
        <Field title="Telemetry coverage"><select value={coverage} onChange={event => setCoverage(event.target.value)}>
          <option value="">All pairs</option><option>With telemetry</option><option>Without telemetry</option><option>Telemetry only</option>
        </select></Field>
        <Field title="Declared strength"><select value={strength} onChange={event => setStrength(event.target.value)}>
          <option value="">All strengths</option>{Object.keys(data.summary.strengths).sort().map(value => <option key={value}>{value}</option>)}
        </select></Field>
        <Field title="Declared evidence"><select value={evidence} onChange={event => setEvidence(event.target.value)}>
          <option value="">All evidence</option>{Object.keys(data.summary.evidence).sort().map(value => <option key={value}>{value}</option>)}
        </select></Field>
      </div>
      {summary && <StatBand className="evidence-stats" entries={[
        ['Dependency pairs', pairs.length], ['With telemetry', summary.withHistory],
        ['Without telemetry', summary.noHistory], ['Telemetry-only pairs', summary.only], ['Timeout observations', summary.timeouts],
      ]} />}
      <div className="explorer-split evidence-split">
        <Panel title="Consumer → provider" subtitle={`${pairItems.length} pairs · historical observations do not change benchmark evidence`}>
          {pairItems.length ? <div className="table-scroll table-tall"><table><caption className="sr-only">Declared dependencies and historical telemetry</caption>
            <thead><tr><th>Pair</th><th>Strength</th><th>Evidence</th><th>Obs.</th><th>Timeouts</th><th>Latency p95</th></tr></thead>
            <tbody>{pairItems.map(pair => <tr key={pairId(pair)} className={item && pairId(item) === pairId(pair) ? 'selected-row' : ''}>
              <td><button type="button" className="table-select" aria-pressed={item && pairId(item) === pairId(pair)} onClick={() => setActive(pairId(pair))}>
                <strong>{pair.consumer_id} → {pair.provider_id}</strong>
                <small>{names.get(pair.consumer_id)} → {names.get(pair.provider_id)}</small>
              </button></td><td>{[...new Set(pair.edges.map(edge => edge.strength))].join(', ') || 'Undeclared'}</td>
              <td>{[...new Set(pair.edges.map(edge => edge.evidence))].join(', ') || 'Historical only'}</td>
              <td>{pair.observation_count}</td><td>{pair.timeout_observations}</td><td>{latency(pair.latency_p95_ms)}</td>
            </tr>)}</tbody></table></div> : <Empty title="No matching pairs">Adjust the filters to see more relationships.</Empty>}
        </Panel>
        {item && <Panel title="Pair details" subtitle={`${item.consumer_id} → ${item.provider_id}`} className="inspector">
          <dl className="key-values">{[
            ['Consumer', names.get(item.consumer_id)], ['Provider', names.get(item.provider_id)], ['Recorded calls', item.total_calls.toLocaleString()],
            ['Latest observation', observedAt(item.latest_observation)], ['Latency samples', item.latency_samples], ['Min / mean', `${latency(item.latency_min_ms)} / ${latency(item.latency_mean_ms)}`],
            ['p50 / p95', `${latency(item.latency_p50_ms)} / ${latency(item.latency_p95_ms)}`], ['Maximum latency', latency(item.latency_max_ms)],
          ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
          <h3>Declared edges</h3>
          {item.edges.length ? <ul className="list">{item.edges.map(edge => <li key={edge.edge_id}>{edge.edge_id} · {edge.contract_type} · {edge.strength} · {edge.evidence}</li>)}</ul> :
            <p className="muted">This pair appears only in recorded telemetry.</p>}
          <h3>Observed statuses</h3>
          {item.observation_count > 0 ? <div className="chart evidence-chart" role="img" aria-label={Object.entries(item.statuses).map(([status, count]) => `${status}: ${count}`).join(', ')}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={Object.entries(item.statuses).map(([status, count]) => ({ status, count }))}>
                <XAxis dataKey="status" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} width={25} tick={{ fontSize: 11 }} />
                <Tooltip cursor={{ fill: '#edf5f1' }} /><Bar dataKey="count" fill="#5bbd92" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div> : <p className="muted">This pair has no historical observations in the workbook.</p>}
        </Panel>}
      </div>
    </>}
  </>
}
