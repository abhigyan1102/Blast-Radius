import type { Batch, Comparison, DatasetSummary, Edit, MitigationRank, Practice, Scenario, Simulation, TelemetryPair, WorkspaceData } from './types'

const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

async function request<T>(route: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/${route}`, init)
  if (!response.ok) {
    const fallback = `Request failed (${response.status}). Check that the local API is running.`
    const body = await response.json().catch(() => ({}))
    const detail: unknown = body.detail
    if (typeof detail === 'string') throw new Error(detail)
    if (Array.isArray(detail)) {
      throw new Error(detail.map((item: { loc?: string[]; message?: string }) =>
        `${item.loc?.slice(1).join('.') || 'Input'} — ${item.message || 'invalid value'}`).join(' '))
    }
    throw new Error(fallback)
  }
  return response.json()
}

function post<T>(route: string, input: unknown) {
  return request<T>(route, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
  })
}

export function workspace(signal: AbortSignal) {
  return request<WorkspaceData>('workspace', { signal })
}

export const api = {
  simulate: (scenario: Scenario) => post<Simulation>('simulations', scenario),
  mitigate: (scenario: Scenario, edits: Edit[]) => post<Comparison>('simulations/mitigate', { scenario, edits }),
  compare: (before: Scenario, after: Scenario) => post<Comparison>('simulations/compare', { before, after }),
  rank: (scenario: Scenario, options: Edit[]) => post<MitigationRank[]>('simulations/mitigate/rank', { scenario, options }),
  batch: (practice: boolean, scenarios: Scenario[]) => post<Batch>('simulations/batch', { practice, scenarios }),
  telemetry: (signal: AbortSignal, dataset: string) => request<TelemetryPair[]>(`telemetry?dataset_version=${encodeURIComponent(dataset)}`, { signal }),
  workbook: (file: File, activate: boolean) => request<{ activated: boolean; dataset: DatasetSummary }>(
    `${activate ? 'dataset/import' : 'topology/validate'}?activate=${activate}&filename=${encodeURIComponent(file.name)}`,
    { method: 'POST', headers: { 'Content-Type': XLSX }, body: file },
  ),
}

export function scenarioFromPractice(practice: Practice): Scenario {
  return { component_id: practice.component_id, change_type: practice.change_type,
    urgency: practice.urgency, description: practice.description }
}

export function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'An unexpected error occurred.'
}
