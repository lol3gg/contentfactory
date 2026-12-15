import type { VercelRequest, VercelResponse } from '@vercel/node'
import { json } from '../_lib/http.js'
import {
  loadWorkspaceState,
  saveWorkspaceState,
  workspaceAdminReady,
} from '../_lib/workspace-rtdb.js'

function opName(req: VercelRequest): string {
  const q = req.query.op
  if (Array.isArray(q) && q[0]) return String(q[0])
  if (typeof q === 'string' && q) return q
  return 'status'
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const op = opName(req)

  if (op === 'status' && req.method === 'GET') {
    return json(res, 200, {
      admin: workspaceAdminReady(),
      mode: workspaceAdminReady() ? 'server' : 'client',
    })
  }

  if (op === 'state' && req.method === 'GET') {
    if (!workspaceAdminReady()) {
      return json(res, 503, { error: 'FIREBASE_SERVICE_ACCOUNT_JSON non configurata su Vercel' })
    }
    try {
      const data = await loadWorkspaceState()
      return json(res, 200, data)
    } catch (e) {
      return json(res, 502, { error: e instanceof Error ? e.message : 'load failed' })
    }
  }

  if (op === 'state' && req.method === 'POST') {
    if (!workspaceAdminReady()) {
      return json(res, 503, { error: 'FIREBASE_SERVICE_ACCOUNT_JSON non configurata su Vercel' })
    }
    const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) as {
      state?: Record<string, unknown>
    }
    if (!body?.state || typeof body.state !== 'object') {
      return json(res, 400, { error: 'state obbligatorio' })
    }
    try {
      await saveWorkspaceState(body.state)
      return json(res, 200, { ok: true })
    } catch (e) {
      return json(res, 502, { error: e instanceof Error ? e.message : 'save failed' })
    }
  }

  return json(res, 404, { error: 'Unknown workspace op' })
}