import type { VercelRequest, VercelResponse } from '@vercel/node'
import { json, requireAgentKey } from '../_lib/http.js'
import { getQueueItem, updateQueueStatus } from '../_lib/queue-store.js'
import type { AgentQueueStatus } from '../_lib/types.js'

const STATUSES: AgentQueueStatus[] = ['in_coda', 'approvato', 'pubblicato', 'annullato']

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' })
  if (!requireAgentKey(req, res)) return
  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
  const id = String(body?.id ?? '')
  const status = String(body?.status ?? '') as AgentQueueStatus
  const postUrl = body?.post_url !== undefined ? String(body.post_url) : undefined
  if (!id) return json(res, 400, { error: 'id obbligatorio' })
  if (!STATUSES.includes(status)) return json(res, 400, { error: 'status non valido' })
  try {
    const updated = await updateQueueStatus(id, status, { postUrl })
    if (!updated) return json(res, 404, { error: 'Video non trovato' })
    json(res, 200, { item: updated })
  } catch (e) {
    json(res, 500, { error: e instanceof Error ? e.message : 'Errore server' })
  }
}