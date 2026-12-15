import type { VercelRequest, VercelResponse } from '@vercel/node'
import { json, requireAgentKey } from '../_lib/http.js'
import { runBeautyAnalytics } from '../_lib/analytics-agent.js'
import { agentApiKey } from '../_lib/server-env.js'

function cronAllowed(req: VercelRequest): boolean {
  const secret = (process.env.CRON_SECRET ?? '').trim()
  if (!secret) return false
  return req.headers.authorization === `Bearer ${secret}`
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET' && req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' })
  const allowed = cronAllowed(req) || (agentApiKey() && String(req.headers['x-api-key'] ?? '') === agentApiKey())
  if (!allowed) {
    if (!requireAgentKey(req, res)) return
  }
  const result = await runBeautyAnalytics()
  json(res, result.ok ? 200 : 500, result)
}
