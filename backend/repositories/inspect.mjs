// Static, bounded inspection only. Repository contents are never executed.
export class InspectionError extends Error {
  constructor(message, status = 400) { super(message); this.status = status }
}
export function parseRepository(input) {
  if (typeof input !== 'string' || input.length > 250) throw new InspectionError('Enter a GitHub repository URL.')
  let url
  try { url = new URL(input.trim()) } catch { throw new InspectionError('Use https://github.com/owner/repository.') }
  const match = url.pathname.match(/^\/([a-zA-Z0-9-]{1,39})\/([a-zA-Z0-9_.-]{1,100})\/?$/)
  if (url.protocol !== 'https:' || url.hostname !== 'github.com' || url.port || url.username || url.password || url.search || url.hash || !match)
    throw new InspectionError('Use a GitHub repository URL without credentials, query parameters, or a branch path.')
  const name = match[2].replace(/\.git$/, '')
  if (!name || name === '.' || name === '..') throw new InspectionError('Invalid repository name.')
  return `${match[1]}/${name}`
}
export async function boundedText(response, limit) {
  if (Number(response.headers.get('content-length')) > limit) throw new InspectionError('Repository response exceeds the inspection size limit.', 413)
  const reader = response.body.getReader(); const chunks = []; let size = 0
  try {
    while (true) {
      const { done, value } = await reader.read(); if (done) break
      size += value.byteLength
      if (size > limit) throw new InspectionError('Repository response exceeds the inspection size limit.', 413)
      chunks.push(value)
    }
  } finally { await reader.cancel() }
  const bytes = new Uint8Array(size); let offset = 0
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength }
  return new TextDecoder().decode(bytes)
}
export async function inspectRepository(input, token = '', fetcher = fetch) {
  const requested = parseRepository(input)
  if (typeof token !== 'string' || token.length > 255 || /\s/.test(token)) throw new InspectionError('The GitHub token format is invalid.')
  const headers = { Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'BlastRadius' }
  if (token) headers.Authorization = `Bearer ${token}`
  // Fixed destination and redirect rejection prevent forwarding credentials to arbitrary hosts.
  const signal = AbortSignal.timeout(25000)
  async function github(path, limit = 2_000_000) {
    const response = await fetcher(`https://api.github.com/repos/${requested}${path ? `/${path}` : ""}`, { headers, redirect: 'error', signal })
    if (response.status === 404) throw new InspectionError('Repository not found or inaccessible. For private repositories, check the selected repository and Contents: read permission on your token.', 404)
    if (response.status === 401) throw new InspectionError('GitHub rejected the token. Check that it is valid and has not expired.', 401)
    if (response.status === 403 || response.status === 429) throw new InspectionError('GitHub denied access or its rate limit was reached. Check token permissions, organization approval, or try again later.', 429)
    if (response.status === 409) throw new InspectionError('This repository is empty. Push a commit before inspecting it.', 422)
    if (!response.ok) throw new InspectionError('GitHub could not complete the inspection. Try again later.', 502)
    return JSON.parse(await boundedText(response, limit))
  }
  const repo = await github('')
  if (repo.full_name.toLowerCase() !== requested.toLowerCase()) throw new InspectionError('Repository moved. Use its current GitHub URL.')
  const commit = await github(`commits/${encodeURIComponent(repo.default_branch)}`)
  const tree = await github(`git/trees/${commit.commit.tree.sha}?recursive=1`, 12_000_000)
  const all = tree.tree.filter(entry => entry.type === 'blob' && entry.mode !== '120000')
  const files = all.filter(entry => !/(^|\/)(node_modules|vendor|\.git|dist|build)\//.test(entry.path))
  const warnings = []
  if (tree.truncated) warnings.push('GitHub truncated the tree; this is a partial inventory.')
  const candidates = files.filter(e => /(^|\/)(package\.json|requirements[^/]*\.txt)$/.test(e.path))
  if (candidates.length > 8) warnings.push(`Inspected the first 8 of ${candidates.length} supported manifests.`)
  const manifests = []; let dependencyCount = 0
  for (const entry of candidates.slice(0, 8)) {
    if (entry.size > 128000) { warnings.push(`Skipped oversized manifest: ${entry.path.slice(0, 140)}`); continue }
    const blob = await github(`git/blobs/${entry.sha}`, 200000)
    if (blob.encoding !== 'base64') { warnings.push(`Unsupported encoding: ${entry.path.slice(0, 140)}`); continue }
    const content = new TextDecoder().decode(Uint8Array.from(atob(blob.content.replace(/\n/g, '')), c => c.charCodeAt(0)))
    let dependencies = []
    try {
      if (entry.path.endsWith('package.json')) {
        const pkg = JSON.parse(content)
        for (const kind of ['dependencies', 'devDependencies', 'peerDependencies']) {
          const values = pkg[kind]
          if (!values || typeof values !== 'object' || Array.isArray(values)) continue
          dependencies.push(...Object.entries(values).filter(([name, version]) => /^(@[\w.-]+\/)?[\w.-]+$/.test(name) && typeof version === 'string').map(([name]) => ({ name: name.slice(0, 120), kind })))
        }
      } else {
        dependencies = content.split(/\r?\n/).map(line => line.trim()).filter(line => line && !line.startsWith('#') && !line.startsWith('-')).flatMap(line => {
          const match = line.match(/^([a-zA-Z0-9][a-zA-Z0-9_.-]*)(?:\[.*?\])?(?:\s*[<>=!~;]|\s*$)/)
          return match ? [{ name: match[1].slice(0, 120), kind: 'python' }] : []
        })
      }
    } catch { warnings.push(`Could not parse manifest: ${entry.path.slice(0, 140)}`); continue }
    dependencyCount += dependencies.length
    if (dependencies.length > 40) warnings.push(`Showing 40 of ${dependencies.length} declarations in ${entry.path.slice(0, 140)}.`)
    manifests.push({ path: entry.path.slice(0, 240), dependencies: dependencies.slice(0, 40), total: dependencies.length })
  }
  const paths = files.map(e => e.path)
  const signals = [
    ['Containers', /(^|\/)(Dockerfile[^/]*|docker-compose[^/]*\.ya?ml|compose\.ya?ml)$/],
    ['Terraform', /\.tf$/], ['GitHub Actions', /^\.github\/workflows\/.*\.ya?ml$/],
    ['Tests', /(^|\/)(__tests__|tests?|specs?)\/|\.(test|spec)\.[^/]+$/],
  ].map(([name, pattern]) => { const matches = paths.filter(path => pattern.test(path)); return { name, count: matches.length, paths: matches.slice(0, 6).map(path => path.slice(0, 240)) } })
  return {
    full_name: repo.full_name, html_url: `https://github.com/${repo.full_name}`, is_private: repo.private,
    branch: repo.default_branch, commit_sha: commit.sha,
    report: { file_count: files.length, manifest_count: manifests.length, dependency_count: dependencyCount,
      manifests, signals, warnings, partial: Boolean(tree.truncated || candidates.length > 8 || warnings.length),
      scope: 'Static inventory of the default branch. Reads up to 8 package.json / requirements manifests. No code execution, vulnerability audit, runtime topology, or repository blast-radius prediction.' },
  }
}
