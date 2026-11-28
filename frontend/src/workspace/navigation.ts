export const benchmarkSections = [
  ['simulator', 'Simulator'], ['infrastructure', 'Infrastructure'], ['mitigation', 'Mitigation'],
  ['report', 'Impact report'], ['evidence', 'Evidence'], ['changes', 'Practice cases'], ['overview', 'Dataset'], ['evaluation', 'Evaluation'],
] as const
export type BenchmarkRoute = typeof benchmarkSections[number][0]
export const workspacePages = [
  { id: 'dashboard', label: 'Repository workspace', detail: 'Connect and inspect public or private repositories' },
  ...benchmarkSections.map(([id, label]) => ({ id, label, detail: 'Participant benchmark' })),
]

// Preserve bookmarks to screens consolidated during the demo cleanup.
export function resolveWorkspaceRoute(value: string) {
  if (value === 'engineering') return 'infrastructure'
  if (value === 'integrations') return 'dashboard'
  return value
}
