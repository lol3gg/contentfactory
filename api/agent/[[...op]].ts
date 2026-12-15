import type { VercelRequest, VercelResponse } from '@vercel/node'
import { json, requireAgentKey } from '../_lib/http.js'
import { runBeautyAnalytics } from '../_lib/analytics-agent.js'
import { routeSegments } from '../_lib/route-op.js'
import { agentApiKey } from '../_lib/server-env.js'

function cronAllowed(req: VercelRequest): boolean {
  const secret = (process.env.CRON_SECRET ?? '').trim()
  if (!secret) return false
  return req.headers.authorization === `Bearer ${secret}`
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const [op] = routeSegments(req, '/api/agent')
  const name = op || 'analytics'

  if (name !== 'analytics') return json(res, 404, { error: 'Unknown agent op' })

  if (req.method !== 'GET' && req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' })
  const allowed = cronAllowed(req) || (agentApiKey() && String(req.headers['x-api-key'] ?? '') === agentApiKey())
  if (!allowed) {
    if (!requireAgentKey(req, res)) return
  }
  const result = await runBeautyAnalytics()
  return json(res, result.ok ? 200 : 500, result)
}