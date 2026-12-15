import type { VercelRequest, VercelResponse } from '@vercel/node'
import { agentApiKey } from './server-env.js'

export function json(res: VercelResponse, status: number, body: unknown) {
  res.status(status).setHeader('Content-Type', 'application/json')
  res.end(JSON.stringify(body))
}

export function requireAgentKey(req: VercelRequest, res: VercelResponse): boolean {
  const expected = agentApiKey()
  if (!expected) {
    json(res, 503, { error: 'CF_AGENT_API_KEY non configurata' })
    return false
  }
  const got = String(req.headers['x-api-key'] ?? '')
  if (got !== expected) {
    json(res, 401, { error: 'Unauthorized' })
    return false
  }
  return true
}