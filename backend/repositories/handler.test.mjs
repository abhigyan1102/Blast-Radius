import assert from 'node:assert/strict'
import test from 'node:test'
import { makeHandler } from './handler.mjs'
const env = { get: () => 'https://project.insforge.app' }
const request = (body = { url: 'https://github.com/team/app' }, token = 'user-jwt') => new Request('https://example.com/inspect', { method: 'POST', headers: token ? { Authorization: `Bearer ${token}` } : {}, body: JSON.stringify(body) })
test('rejects anonymous and invalid sessions before fetching GitHub', async () => {
  let fetched = false
  const handler = makeHandler(() => ({ auth: { getCurrentUser: async () => ({ data: { user: null } }) } }), env, async () => { fetched = true })
  assert.equal((await handler(request({}, ''))).status, 401)
  assert.equal((await handler(request())).status, 401)
  assert.equal(fetched, false)
})
test('limits authenticated input before invoking inspector', async () => {
  let fetched = false
  const handler = makeHandler(() => ({ auth: { getCurrentUser: async () => ({ data: { user: { id: 'owner' } } }) } }), env, async () => { fetched = true })
  assert.equal((await handler(request({ token: 'x'.repeat(5000) }))).status, 413)
  assert.equal(fetched, false)
})
test('uses verified owner, never request owner, and does not persist GitHub token', async () => {
  let stored, passedToken
  const inspected = { full_name: 'team/app', report: {}, html_url: 'https://github.com/team/app' }
  const query = { select() { return this }, eq() { return this }, maybeSingle: async () => ({ data: null }), insert(rows) { stored = rows; return this }, single: async () => ({ data: { ...stored[0], id: 'report-id' } }) }
  const handler = makeHandler(options => { assert.equal(options.accessToken, 'user-jwt'); return { auth: { getCurrentUser: async () => ({ data: { user: { id: 'verified-owner' } } }) }, database: { from: () => query } } }, env, async (_url, token) => { passedToken = token; return inspected })
  const response = await handler(request({ url: inspected.html_url, user_id: 'victim-id', token: 'private-test-token' }))
  assert.equal(response.status, 200); assert.equal(stored[0].user_id, 'verified-owner'); assert.equal(passedToken, 'private-test-token')
  assert.ok(!JSON.stringify(stored).includes('private-test-token'))
})
test('unexpected failures are redacted', async () => {
  const handler = makeHandler(() => { throw new Error('github_pat_secret') }, env)
  const response = await handler(request())
  assert.equal(response.status, 502); assert.ok(!(await response.text()).includes('github_pat_secret'))
})
