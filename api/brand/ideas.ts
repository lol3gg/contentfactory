import type { VercelRequest, VercelResponse } from '@vercel/node'
import { randomUUID } from 'node:crypto'
import { json, requireAgentKey } from '../_lib/http.js'
import { patchWorkspaceState } from '../_lib/workspace-patch.js'
import { publicError } from '../_lib/public-error.js'
import { isBrandId } from '../_lib/types.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' })
  if (!requireAgentKey(req, res)) return
  const body = (req.body ?? {}) as { brandId?: string; title?: string; note?: string; scheduledFor?: string }
  if (!isBrandId(String(body.brandId ?? ''))) return json(res, 400, { error: 'brand non valido' })
  const title = String(body.title ?? '').trim()
  if (!title) return json(res, 400, { error: 'title mancante' })
  const scheduledFor = /^\d{4}-\d{2}-\d{2}$/.test(String(body.scheduledFor ?? ''))
    ? String(body.scheduledFor)
    : new Date().toISOString().slice(0, 10)
  try {
    const idea = {
      id: randomUUID(),
      brandId: body.brandId,
      title,
      note: String(body.note ?? ''),
      scheduledFor,
      status: 'queued',
    }
    await patchWorkspaceState((state) => {
      const list = Array.isArray(state.plannedIdeas) ? [...(state.plannedIdeas as object[])] : []
      list.unshift(idea)
      state.plannedIdeas = list.slice(0, 80)
    })
    json(res, 200, { ok: true, idea })
  } catch (error) {
    json(res, 500, { error: publicError(error) })
  }
}
