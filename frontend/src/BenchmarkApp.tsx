import { Suspense, lazy, useEffect, useState } from 'react'
import { ArrowUpRight, Menu, X } from 'lucide-react'
import { errorMessage, workspace } from './api'
import { blankScenario } from './components/ScenarioFields'
import { ErrorNote, Loading } from './components/ui'
import type { Scenario, Simulation, WorkspaceData } from './types'

const Overview = lazy(() => import('./views/Overview'))
const Infrastructure = lazy(() => import('./views/Infrastructure'))
const Simulator = lazy(() => import('./views/Simulator'))
const Mitigation = lazy(() => import('./views/Mitigation'))
const Evidence = lazy(() => import('./views/Evidence'))
const Evaluation = lazy(() => import('./views/Evaluation'))

const sections = [
  ['overview', 'Overview'], ['infrastructure', 'Infrastructure'], ['simulator', 'Simulator'],
  ['mitigation', 'Mitigation'], ['evidence', 'Evidence'], ['evaluation', 'Evaluation'],
] as const
type Route = typeof sections[number][0]

function route(): Route {
  const hash = window.location.hash.slice(1)
  return sections.find(([id]) => id === hash)?.[0] || 'overview'
}

function Brand() {
  return <a href="#overview" className="brand" aria-label="BlastRadius overview"><span className="brand-mark" aria-hidden="true"><i /></span>BlastRadius</a>
}

export default function BenchmarkApp() {
  const [page, setPage] = useState<Route>(route)
  const [data, setData] = useState<WorkspaceData>()
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [menu, setMenu] = useState(false)
  const [scenario, setScenario] = useState<Scenario>(blankScenario)
  const [result, setResult] = useState<Simulation | null>(null)

  useEffect(() => {
    function change() {
      setPage(route())
      setMenu(false)
      if (window.location.hash !== '#main-content') window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])

  useEffect(() => {
    const title = sections.find(([id]) => id === page)?.[1]
    document.title = `${title} | BlastRadius`
  }, [page])

  useEffect(() => {
    const abort = new AbortController()
    workspace(abort.signal).then(setData).catch(failure => {
      if (!abort.signal.aborted) setError(errorMessage(failure))
    })
    return () => abort.abort()
  }, [attempt])

  function refresh() {
    setData(undefined); setError(''); setResult(null); setScenario(blankScenario); setAttempt(attempt + 1)
  }

  const currentResult = result && result.dataset_version === data?.topology.dataset_version ? result : null

  return <>
    <a href="#main-content" className="skip-link" onClick={event => {
      event.preventDefault()
      document.getElementById('main-content')?.focus()
    }}>Skip to content</a>
    <header className="site-header">
      <div className="header-inner">
        <a href="#dashboard" className="text-link">Workspace</a>
        <Brand />
        <button className="button menu-button icon-button" type="button" aria-label={menu ? 'Close navigation' : 'Open navigation'}
          aria-expanded={menu} aria-controls="main-navigation" onClick={() => setMenu(!menu)}>{menu ? <X size={23} /> : <Menu size={23} />}</button>
        <nav id="main-navigation" className={menu ? 'open' : ''} aria-label="Main navigation">
          {sections.map(([id, label]) => <a key={id} href={`#${id}`} onClick={() => setMenu(false)}
            aria-current={page === id ? 'page' : undefined}>{label}</a>)}
        </nav>
      </div>
    </header>
    <main id="main-content" tabIndex={-1} className={`page w-full max-w-full overflow-x-clip page-${page}`}>
      {!data ? error ? <div className="stack"><ErrorNote message={error} /><button className="button secondary retry" type="button"
        onClick={refresh}>Retry workspace</button></div> : <Loading /> :
        <Suspense fallback={<Loading label="Loading view" />}>
          {page === 'overview' && <Overview data={data} onImport={refresh} />}
          {page === 'infrastructure' && <Infrastructure data={data} />}
          {page === 'simulator' && <Simulator data={data} scenario={scenario} onScenario={setScenario} result={currentResult} onResult={setResult} />}
          {page === 'mitigation' && <Mitigation data={data} last={currentResult} />}
          {page === 'evidence' && <Evidence data={data} />}
          {page === 'evaluation' && <Evaluation data={data} />}
        </Suspense>}
    </main>
    <footer className="site-footer">
      <div><Brand /><span>INNOVEDAM 2026 · Before It Breaks</span></div>
      <a href="/api/openapi.json" target="_blank" rel="noreferrer" className="text-link">OpenAPI schema <ArrowUpRight size={15} /></a>
    </footer>
  </>
}

