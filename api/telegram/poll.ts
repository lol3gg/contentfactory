import type { VercelRequest, VercelResponse } from '@vercel/node'
import { json } from '../_lib/http.js'
import { pollUpdates } from '../_lib/telegram-server.js'
import { telegramChatId } from '../_lib/server-env.js'
import { isBrandId } from '../_lib/types.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' })
  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
  const brandId = String(body?.brandId ?? '')
  const offset = body?.offset !== undefined ? Number(body.offset) : undefined
  const minDate = body?.minDate !== undefined ? Number(body.minDate) : undefined
  if (!isBrandId(brandId)) return json(res, 400, { error: 'brandId non valido' })
  const chatId = telegramChatId()
  if (!chatId) return json(res, 200, { updates: [] })
  try {
    const all = await pollUpdates(brandId, offset)
    const updates = all.filter((u: { callback_query?: { message?: { date?: number; chat?: { id: number } } }; message?: { date?: number; chat?: { id: number } } }) => {
      const cq = u.callback_query
      const date = cq?.message?.date ?? u.message?.date ?? 0
      const chat = String(cq?.message?.chat?.id ?? u.message?.chat?.id ?? '')
      if (chat !== chatId) return false
      if (minDate !== undefined && date < minDate) return false
      return true
    })
    json(res, 200, { updates })
  } catch (e) {
    json(res, 500, { error: e instanceof Error ? e.message : 'poll failed' })
  }
}