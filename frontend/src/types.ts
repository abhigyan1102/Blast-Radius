export type Risk = 'High' | 'Degraded' | 'Uncertain' | 'Unexposed'
export type ChangeType = 'Unavailable' | 'API incompatible' | 'Schema incompatible' | 'Event incompatible' | 'Auth incompatible'
export type Urgency = 'Planned' | 'Emergency'

export interface Component {
  component_id: string
  name: string
  domain: string
  type: string
  criticality: string
  version: string | null
  owner: string | null
}

export interface Dependency {
  edge_id: string
  consumer_id: string
  provider_id: string
  contract_type: string
  strength: string
  evidence: string
}

export interface Topology {
  components: Component[]
  dependencies: Dependency[]
  cycles: string[][]
  dataset_version: string
}

export interface DatasetSummary {
  dataset_version: string
  source_name: string
  components: number
  dependencies: number
  domains: number
  observations: number
  practice_changes: number
  cycles: number
  health: string
  strengths: Record<string, number>
  evidence: Record<string, number>
  criticality: Record<string, number>
  domain_counts: Record<string, number>
  change_types: ChangeType[]
  urgencies: Urgency[]
  warnings: string[]
}

export interface Scenario {
  component_id: string
  change_type: ChangeType
  urgency: Urgency
  description: string
}

export interface Practice extends Scenario { change_id: string }

export interface TelemetryPair {
  consumer_id: string
  provider_id: string
  edges: Dependency[]
  observation_count: number
  total_calls: number
  statuses: Record<string, number>
  timeout_observations: number
  latency_samples: number
  latency_min_ms: number | null
  latency_mean_ms: number | null
  latency_p50_ms: number | null
  latency_p95_ms: number | null
  latency_max_ms: number | null
  latest_observation: string | null
}

export interface Action { component_id: string; owner: string; title: string; reason: string; priority: number }
export interface PathStep { edge: Dependency; risk: Risk; telemetry: TelemetryPair | null }

export interface Affected {
  component_id: string
  component_name: string
  domain: string
  owner: string | null
  criticality: string
  risk: Risk
  is_root: boolean
  is_direct: boolean
  is_indirect: boolean
  minimum_hop_distance: number
  strongest_path: string[]
  strongest_path_edge_ids: string[]
  explanation: string
  rule_ids: string[]
  evidence_summary: PathStep[]
  recommended_actions: Action[]
}

export interface Counts {
  exposed: number
  downstream: number
  high: number
  degraded: number
  uncertain: number
  domains: number
  owners: number
  direct: number
  indirect: number
  tier_zero: number
}

export interface Simulation {
  simulation_id: string
  root_component: Component
  change_type: ChangeType
  urgency: Urgency
  description: string
  dataset_version: string
  engine_version: string
  summary: Counts
  affected_components: Affected[]
  affected_edges: Dependency[]
  unaffected_components: Component[]
  warnings: string[]
  assumptions: string[]
  action_plan: Record<string, Action[]>
  execution_time_ms: number
}

export type Edit =
  | { kind: 'soften' | 'isolate'; edge_id: string }
  | { kind: 'evidence'; edge_id: string; evidence: 'Observed' | 'Confirmed' | 'Inferred' }
  | { kind: 'add'; dependency: Dependency }
  | { kind: 'compatible' }

export interface Comparison {
  original: Simulation
  variant: Simulation
  changes: { component_id: string; component_name: string; criticality: string; before: Risk; after: Risk }[]
  changed_edges: { kind: string; edge_id: string; before: Dependency | null; after: Dependency | null }[]
  assumptions: string[]
  ranking_key: number[]
}

export interface RiskPair { component_id: string; risk: Risk; is_root: boolean }
export interface BatchCase {
  scenario_id: string
  scenario: Scenario
  summary: Counts | null
  pairs: RiskPair[]
  deterministic: boolean | null
  execution_time_ms: number | null
  error: string | null
}
export interface Batch {
  cases: BatchCase[]
  completed: number
  failed: number
  deterministic: number
  dataset_version: string
  elapsed_ms: number
}

export interface WorkspaceData { can_activate_workbook: boolean; topology: Topology; summary: DatasetSummary; practices: Practice[] }


export interface MitigationRank {
  variant_id: string
  dataset_version: string
  summary: Counts
  assumptions: string[]
  ranking_key: number[]
}
