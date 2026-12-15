import type { VercelRequest, VercelResponse } from '@vercel/node'
import { json, requireAgentKey } from './_lib/http.js'
import { listQueue } from './_lib/queue-store.js'
import { isBrandId } from './_lib/types.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return json(res, 405, { error: 'Method not allowed' })
  if (!requireAgentKey(req, res)) return
  const brand = String(req.query.brand ?? '')
  if (!isBrandId(brand)) return json(res, 400, { error: 'brand obbligatorio (beauty-suite | manny-flow | devology)' })
  try {
    const items = await listQueue(brand)
    json(res, 200, { brand, items })
  } catch (e) {
    json(res, 500, { error: e instanceof Error ? e.message : 'Errore server' })
  }
}