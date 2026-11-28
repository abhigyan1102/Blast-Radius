export const benchmarkSections = [
  ['engineering', 'Engineering'], ['integrations', 'Integrations'], ['changes', 'Changes'],
  ['simulator', 'Simulator'], ['infrastructure', 'Infrastructure'], ['mitigation', 'Mitigation'],
  ['report', 'Impact report'], ['evidence', 'Evidence'], ['evaluation', 'Evaluation'], ['overview', 'Dataset'],
] as const
export type BenchmarkRoute = typeof benchmarkSections[number][0]
export const workspacePages = [
  { id: 'dashboard', label: 'Repository workspace', detail: 'Connect and inspect public or private repositories' },
  ...benchmarkSections.map(([id, label]) => ({ id, label, detail: 'Participant benchmark' })),
]
export const integrations = [
  { id: 'github', name: 'GitHub repositories', category: 'Repository inventory', state: 'Available', description: 'Inspect a commit-pinned tree and supported manifests. Public and private repositories; saved reports belong to your account.', action: 'Connect repository', href: '#dashboard' },
  { id: 'workbook', name: 'Participant workbook', category: 'Declared topology', state: 'Available', description: 'Validate an XLSX against the participant schema. Hosted simulations use the fixed participant dataset.', action: 'Validate workbook', href: '#overview' },
  { id: 'openapi', name: 'OpenAPI specifications', category: 'API contracts', state: 'Backend required', description: 'Specification parsing and version comparisons are not available.' },
  { id: 'compose', name: 'Docker Compose / SQL migrations', category: 'Infrastructure artifacts', state: 'Backend required', description: 'Repository inspection detects file-presence signals; it does not parse them into runtime dependencies.' },
  { id: 'cloud', name: 'Cloud / Kubernetes / telemetry', category: 'Runtime discovery', state: 'Backend required', description: 'Live discovery, credentials management and scan jobs require additional backend support.' },
] as const
