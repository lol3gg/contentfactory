import type { VercelRequest, VercelResponse } from '@vercel/node'
import { agentApiKey, vercelProductionUrl } from './server-env.js'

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

function allowedDashboardOrigins(): Set<string> {
  const extra = (process.env.CF_PUBLIC_URL ?? '').trim()
  const vercel = vercelProductionUrl()
  return new Set(
    [
      'https://contentfactory-iota.vercel.app',
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      extra,
      vercel,
    ].filter(Boolean),
  )
}

/** GET/PUT workspace: x-api-key (agente) oppure Origin della dashboard — nessun segreto nel bundle. */
export function requireWorkspaceAccess(req: VercelRequest, res: VercelResponse): boolean {
  const expected = agentApiKey()
  const got = String(req.headers['x-api-key'] ?? '')
  if (expected && got === expected) return true

  const origins = allowedDashboardOrigins()
  const origin = String(req.headers.origin ?? '').replace(/\/$/, '')
  if (origin && origins.has(origin)) return true

  const host = String(req.headers.host ?? '')
  if (host && (origin === `https://${host}` || origin === `http://${host}`)) return true

  const referer = String(req.headers.referer ?? '')
  if ([...origins].some((o) => referer.startsWith(o))) return true

  json(res, 401, { error: 'Unauthorized' })
  return false
}