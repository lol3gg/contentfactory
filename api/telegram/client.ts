import type { VercelRequest, VercelResponse } from '@vercel/node'
import { json } from '../_lib/http.js'
import { sendClientTelegramOp } from '../_lib/telegram-server.js'
import { isBrandId } from '../_lib/types.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' })
  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
  const brandId = String(body?.brandId ?? '')
  const op = String(body?.op ?? '')
  const payload = (body?.payload ?? {}) as Record<string, unknown>
  if (!isBrandId(brandId)) return json(res, 400, { error: 'brandId non valido' })
  if (!op) return json(res, 400, { error: 'op obbligatorio' })
  const result = await sendClientTelegramOp(brandId, op, payload)
  json(res, result.ok ? 200 : 502, result)
}