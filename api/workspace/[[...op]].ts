import type { VercelRequest, VercelResponse } from '@vercel/node'
import { json, requireWorkspaceAccess } from '../_lib/http.js'
import {
  loadWorkspaceState,
  saveWorkspaceState,
  workspaceServerReady,
} from '../_lib/workspace-store.js'

function opName(req: VercelRequest): string {
  const q = req.query.op
  if (Array.isArray(q) && q[0]) return String(q[0])
  if (typeof q === 'string' && q) return q
  const path = String(req.url ?? '').split('?')[0] ?? ''
  const after = path.replace(/^\/api\/workspace\/?/i, '')
  const first = after.split('/').filter(Boolean)[0] ?? ''
  return first
}

function readStateBody(req: VercelRequest): Record<string, unknown> | null {
  const body = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body) as {
    state?: Record<string, unknown>
  } | null
  if (!body?.state || typeof body.state !== 'object') return null
  return body.state
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const op = opName(req)
  const isStateOp = op === '' || op === 'state'

  if (op === 'status' && req.method === 'GET') {
    return json(res, 200, {
      admin: workspaceServerReady(),
      mode: workspaceServerReady() ? 'supabase' : 'none',
      provider: 'supabase',
    })
  }

  if (!requireWorkspaceAccess(req, res)) return

  if (isStateOp && req.method === 'GET') {
    if (!workspaceServerReady()) {
      return json(res, 503, { error: 'SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY non configurati su Vercel' })
    }
    try {
      const data = await loadWorkspaceState()
      return json(res, 200, data)
    } catch (e) {
      return json(res, 502, { error: 'workspace load failed' })
    }
  }

  if (isStateOp && (req.method === 'PUT' || req.method === 'POST')) {
    if (!workspaceServerReady()) {
      return json(res, 503, { error: 'SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY non configurati su Vercel' })
    }
    let state: Record<string, unknown> | null
    try {
      state = readStateBody(req)
    } catch {
      return json(res, 400, { error: 'JSON non valido' })
    }
    if (!state) return json(res, 400, { error: 'state obbligatorio' })
    try {
      await saveWorkspaceState(state)
      return json(res, 200, { ok: true })
    } catch {
      return json(res, 502, { error: 'workspace save failed' })
    }
  }

  return json(res, 404, { error: 'Unknown workspace op' })
}
