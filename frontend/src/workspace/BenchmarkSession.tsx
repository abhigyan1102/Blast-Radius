import { createContext, useContext, useState, type ReactNode } from 'react'
import { blankScenario } from '../components/ScenarioFields'
import type { Scenario, Simulation } from '../types'
export interface RecentAnalysis { result: Simulation; receivedAt: string }
interface Session {
  scenario: Scenario; setScenario: (value: Scenario) => void
  result: Simulation | null; setResult: (value: Simulation | null) => void
  focusComponent: string; setFocusComponent: (id: string) => void
  recent: RecentAnalysis[]; clear: () => void
}
const Context = createContext<Session | null>(null)
export function BenchmarkSessionProvider({ children }: { children: ReactNode }) {
  const [focusComponent, setFocusComponent] = useState('')
  const [scenario, setScenario] = useState<Scenario>(blankScenario)
  const [result, updateResult] = useState<Simulation | null>(null)
  const [recent, setRecent] = useState<RecentAnalysis[]>([])
  function setResult(value: Simulation | null) {
    updateResult(value)
    if (value) setRecent(items => [{ result: value, receivedAt: items.find(item => item.result.simulation_id === value.simulation_id)?.receivedAt || new Date().toISOString() }, ...items.filter(item => item.result.simulation_id !== value.simulation_id)].slice(0, 20))
  }
  function clear() { setFocusComponent(''); setScenario(blankScenario); updateResult(null); setRecent([]) }
  return <Context.Provider value={{ focusComponent, setFocusComponent, scenario, setScenario, result, setResult, recent, clear }}>{children}</Context.Provider>
}
export function useBenchmarkSession() {
  const session = useContext(Context)
  if (!session) throw new Error('Benchmark session provider is missing')
  return session
}
