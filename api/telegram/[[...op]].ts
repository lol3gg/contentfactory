import type { VercelRequest, VercelResponse } from '@vercel/node'
import { json } from '../_lib/http.js'
import { routeSegments } from '../_lib/route-op.js'
import {
  answerCallback,
  pollUpdates,
  sendClientTelegramOp,
  sendMessage,
  sendVideoWithApprovalButtons,
} from '../_lib/telegram-server.js'
import { getQueueItem, nextInQueue, updateQueueStatus } from '../_lib/queue-store.js'
import { telegramChatId, telegramConfigured, telegramUsername, telegramWebhookSecret } from '../_lib/server-env.js'
import { BRAND_IDS, isBrandId, type BrandId } from '../_lib/types.js'

type TgUpdate = {
  callback_query?: {
    id: string
    data?: string
    message?: { chat: { id: number } }
  }
}

async function handleAgentCallback(brand: BrandId, data: string, cqId: string) {
  const parts = data.split(':')
  if (parts[0] !== 'agent') return false
  const action = parts[1]
  if (action === 'approve') {
    const id = parts[2]
    const item = await getQueueItem(id!)
    if (!item) {
      await answerCallback(brand, cqId, 'Video non più in coda')
      return true
    }
    await updateQueueStatus(id!, 'approvato')
    await answerCallback(brand, cqId, 'Approvato ✅')
    await sendMessage(brand, `✅ Hai approvato «${item.title}».\nStato: approvato in Content Factory.`)
    return true
  }
  if (action === 'next') {
    const brandFromCb = parts[2] as BrandId
    const currentId = parts[3]
    const targetBrand = isBrandId(brandFromCb) ? brandFromCb : brand
    await answerCallback(brand, cqId, 'Prossimo in coda…')
    const next = await nextInQueue(targetBrand, currentId)
    if (!next) {
      await sendMessage(brand, 'Non ci sono altri video in coda per questo brand.')
      return true
    }
    await sendVideoWithApprovalButtons(next)
    return true
  }
  return false
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const seg = routeSegments(req, '/api/telegram')
  const op = seg[0] ?? 'status'

  if (op === 'status') {
    const chat = telegramChatId()
    return json(res, 200, {
      ready: BRAND_IDS.every((id) => telegramConfigured(id)),
      chatConfigured: Boolean(chat),
      chatIdSuffix: chat.length > 4 ? chat.slice(-4) : chat ? '****' : '',
      brands: Object.fromEntries(
        BRAND_IDS.map((id) => [
          id,
          {
            username:
              telegramUsername(id) ||
              (id === 'devology' ? '@devology_cf_bot' : id === 'manny-flow' ? '@maniflow_cf_bot' : '@beautysuite_cf_bot'),
            live: telegramConfigured(id),
          },
        ]),
      ),
    })
  }

  if (op === 'client' && req.method === 'POST') {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
    const brandId = String(body?.brandId ?? '')
    const teleOp = String(body?.op ?? '')
    const payload = (body?.payload ?? {}) as Record<string, unknown>
    if (!isBrandId(brandId)) return json(res, 400, { error: 'brandId non valido' })
    if (!teleOp) return json(res, 400, { error: 'op obbligatorio' })
    const result = await sendClientTelegramOp(brandId, teleOp, payload)
    return json(res, result.ok ? 200 : 502, result)
  }

  if (op === 'poll' && req.method === 'POST') {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
    const brandId = String(body?.brandId ?? '')
    const offset = body?.offset !== undefined ? Number(body.offset) : undefined
    const minDate = body?.minDate !== undefined ? Number(body.minDate) : undefined
    if (!isBrandId(brandId)) return json(res, 400, { error: 'brandId non valido' })
    const chatId = telegramChatId()
    if (!chatId) return json(res, 200, { updates: [] })
    try {
      const all = await pollUpdates(brandId, offset)
      const updates = all.filter((u) => {
        const cq = u.callback_query
        const date = cq?.message?.date ?? u.message?.date ?? 0
        const chat = String(cq?.message?.chat?.id ?? u.message?.chat?.id ?? '')
        if (chat !== chatId) return false
        if (minDate !== undefined && date < minDate) return false
        return true
      })
      return json(res, 200, { updates })
    } catch (e) {
      return json(res, 500, { error: e instanceof Error ? e.message : 'Errore poll' })
    }
  }

  if (op === 'webhook') {
    const brandParam = seg[1] ?? ''
    if (!isBrandId(brandParam)) return json(res, 400, { error: 'brand non valido' })
    const brand: BrandId = brandParam
    if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' })
    const secret = telegramWebhookSecret(brand)
    const header = String(req.headers['x-telegram-bot-api-secret-token'] ?? '')
    if (!secret || header !== secret) return json(res, 401, { error: 'Webhook non autorizzato' })
    const update = req.body as TgUpdate
    const cq = update.callback_query
    if (!cq?.data) return json(res, 200, { ok: true })
    try {
      if (await handleAgentCallback(brand, cq.data, cq.id)) return json(res, 200, { ok: true })
      await answerCallback(brand, cq.id, 'Azione non gestita su questo webhook')
      return json(res, 200, { ok: true })
    } catch (e) {
      return json(res, 500, { error: e instanceof Error ? e.message : 'Errore webhook' })
    }
  }

  return json(res, 404, { error: 'Unknown telegram op' })
}