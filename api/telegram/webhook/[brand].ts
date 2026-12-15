import type { VercelRequest, VercelResponse } from '@vercel/node'
import { json } from '../../_lib/http.js'
import { getQueueItem, nextInQueue, updateQueueStatus } from '../../_lib/queue-store.js'
import { answerCallback, sendMessage, sendVideoWithApprovalButtons } from '../../_lib/telegram-server.js'
import { telegramWebhookSecret } from '../../_lib/server-env.js'
import { isBrandId, type BrandId } from '../../_lib/types.js'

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
  const brandParam = String((req.query as { brand?: string }).brand ?? '')
  if (!isBrandId(brandParam)) return json(res, 400, { error: 'brand non valido' })
  const brand: BrandId = brandParam

  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' })

  const secret = telegramWebhookSecret(brand)
  const header = String(req.headers['x-telegram-bot-api-secret-token'] ?? '')
  if (!secret || header !== secret) return json(res, 401, { error: 'Webhook non autorizzato' })

  const update = req.body as TgUpdate
  const cq = update.callback_query
  if (!cq?.data) {
    json(res, 200, { ok: true })
    return
  }

  try {
    if (await handleAgentCallback(brand, cq.data, cq.id)) {
      json(res, 200, { ok: true })
      return
    }
    await answerCallback(brand, cq.id, 'Azione non gestita su questo webhook')
    json(res, 200, { ok: true })
  } catch (e) {
    json(res, 500, { error: e instanceof Error ? e.message : 'Errore webhook' })
  }
}