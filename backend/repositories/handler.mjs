import { inspectRepository, InspectionError, boundedText } from './inspect.mjs'
// The caller's JWT is verified by InsForge; the database uses the same identity and RLS.
export function makeHandler(createClient, env, inspector = inspectRepository) {
  const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type, Authorization, apikey', 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }
  const respond = (body, status = 200) => new Response(JSON.stringify(status >= 400 ? { error: 'INSPECTION_ERROR', message: body.error } : body), { status, headers })
  return async request => {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    if (request.method !== 'POST') return respond({ error: 'Method not allowed' }, 405)
    const bearer = request.headers.get('Authorization')?.match(/^Bearer (\S+)$/)?.[1]
    if (!bearer) return respond({ error: 'Sign in to inspect a repository.' }, 401)
    try {
      const client = createClient({ baseUrl: env.get('INSFORGE_BASE_URL'), accessToken: bearer })
      const { data: identity, error: authError } = await client.auth.getCurrentUser()
      if (authError || !identity?.user?.id) return respond({ error: 'Your session expired. Sign in again.' }, 401)
      const raw = await boundedText(request, 4096)
      let body
      try { body = JSON.parse(raw) } catch { return respond({ error: 'Invalid JSON request.' }, 400) }
      const result = await inspector(body?.url, body?.token || '')
      const { data: existing, error: lookupError } = await client.database.from('repository_inspections').select('id').eq('user_id', identity.user.id).eq('full_name', result.full_name).maybeSingle()
      if (lookupError) return respond({ error: 'Could not read workspace. Please retry.' }, 503)
      const table = client.database.from('repository_inspections')
      const write = existing ? table.update({ html_url: result.html_url, is_private: result.is_private, branch: result.branch, commit_sha: result.commit_sha, report: result.report, inspected_at: new Date().toISOString() }).eq('id', existing.id) : table.insert([{ ...result, user_id: identity.user.id }])
      const { data, error } = await write.select().single()
      if (error) return respond({ error: 'Inspection finished, but saving failed. Please retry.' }, 503)
      return respond({ inspection: data })
    } catch (error) {
      if (error instanceof InspectionError) return respond({ error: error.message }, error.status)
      // Never echo raw exceptions, headers, tokens, source content, or upstream response bodies.
      return respond({ error: 'Inspection could not complete. The connection may have timed out. Please retry.' }, 502)
    }
  }
}
