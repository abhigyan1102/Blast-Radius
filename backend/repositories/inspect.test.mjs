import assert from 'node:assert/strict'
import test from 'node:test'
import { inspectRepository, parseRepository } from './inspect.mjs'
const sha = 'a'.repeat(40)
const source = JSON.stringify({ dependencies: { react: '^19', sdk: 'https://token-secret@example.com/repo' }, scripts: { postinstall: 'touch /tmp/bad' } })
function fixture(overrides = {}) {
  const requests = []
  const fetcher = async (url, options) => {
    requests.push({ url, options })
    const path = url.replace('https://api.github.com/repos/team/app', '').replace(/^\//, '')
    const data = path === '' ? { full_name: 'team/app', private: true, default_branch: 'main' } : path === 'commits/main' ? { sha, commit: { tree: { sha } } } : path.startsWith('git/trees/') ? { truncated: false, tree: [
      { path: 'package.json', type: 'blob', sha, size: 100 }, { path: 'Dockerfile', type: 'blob' }, { path: '.github/workflows/test.yml', type: 'blob' }, { path: 'node_modules/other/package.json', type: 'blob', sha }, { path: 'requirements.txt', type: 'blob', sha: 'b'.repeat(40), size: 100 }, { path: 'linked/package.json', type: 'blob', mode: '120000', sha },
    ] } : { encoding: 'base64', content: btoa(path.endsWith('b'.repeat(40)) ? 'fastapi==0.1\n# comment\n-r private.txt\nhttps://credentials@example.com/pkg' : source) }
    return new Response(JSON.stringify(overrides[path] || data), { status: 200 })
  }
  return { requests, fetcher }
}
test('rejects SSRF, credential URLs, query tokens, and branch URLs', () => {
  for (const input of ['http://github.com/a/b', 'https://evil.com/a/b', 'https://github.com.evil.com/a/b', 'https://user:token@github.com/a/b', 'https://github.com/a/b?token=secret', 'https://github.com/a/b/tree/main', 'https://github.com/a/b#x', 'https://github.com/a/b%2Fsecret']) assert.throws(() => parseRepository(input))
  assert.equal(parseRepository('https://github.com/team/app.git/'), 'team/app')
})
test('inspects pinned manifests without persisting tokens, URLs, scripts or source', async () => {
  const { fetcher, requests } = fixture()
  const result = await inspectRepository('https://github.com/team/app', 'github_pat_test', fetcher)
  assert.equal(result.is_private, true); assert.equal(result.commit_sha, sha)
  assert.equal(result.report.manifest_count, 2); assert.equal(result.report.dependency_count, 3)
  assert.equal(result.report.signals[0].count, 1)
  assert.equal(result.report.signals[2].count, 1)
  assert.equal(result.report.file_count, 4)
  const saved = JSON.stringify(result)
  for (const secret of ['github_pat_test', 'token-secret', 'credentials', 'postinstall', 'touch /tmp/bad']) assert.ok(!saved.includes(secret))
  assert.ok(requests.every(({ url, options }) => url.startsWith('https://api.github.com/repos/team/app') && options.redirect === 'error' && options.headers.Authorization === 'Bearer github_pat_test'))
})
test('reports truncated trees and skipped oversized manifests', async () => {
  const { fetcher } = fixture({ [`git/trees/${sha}?recursive=1`]: { truncated: true, tree: [{ path: 'package.json', type: 'blob', size: 150000, sha }] } })
  const result = await inspectRepository('https://github.com/team/app', '', fetcher)
  assert.equal(result.report.partial, true); assert.equal(result.report.manifest_count, 0); assert.equal(result.report.warnings.length, 2)
})
test('maps private access failures without leaking GitHub response content', async () => {
  for (const status of [401, 403, 404, 429]) {
    await assert.rejects(() => inspectRepository('https://github.com/team/app', '', async () => new Response('sensitive-upstream-body', { status })), error => !error.message.includes('sensitive-upstream-body') && error.status >= 400)
  }
})
test('rejects oversized upstream response', async () => {
  await assert.rejects(() => inspectRepository('https://github.com/team/app', '', async () => new Response('{}', { headers: { 'content-length': '30000000' } })), /size limit/)
})
test('limits manifest fetching to eight and makes incomplete coverage explicit', async () => {
  const { fetcher } = fixture({ [`git/trees/${sha}?recursive=1`]: { truncated: false, tree: Array.from({ length: 12 }, (_, i) => ({ path: `${i}/package.json`, type: 'blob', size: 100, sha })) } })
  const result = await inspectRepository('https://github.com/team/app', '', fetcher)
  assert.equal(result.report.manifest_count, 8); assert.equal(result.report.partial, true)
})
