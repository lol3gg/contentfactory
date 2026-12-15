import type { BrandId } from './types.js'
import { telegramBotToken, telegramChatId } from './server-env.js'
import type { AgentQueueItem } from './types.js'

type ReplyMarkup = { inline_keyboard: { text: string; callback_data: string }[][] }

async function tgCall(token: string, method: string, body: Record<string, unknown> | FormData) {
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: isForm ? undefined : { 'Content-Type': 'application/json' },
    body: isForm ? body : JSON.stringify(body),
  })
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; description?: string; result?: unknown }
  if (!res.ok || !data.ok) throw new Error(data.description || `HTTP ${res.status}`)
  return data.result
}

export async function sendMessage(
  brandId: BrandId,
  text: string,
  replyMarkup?: ReplyMarkup,
): Promise<void> {
  const token = telegramBotToken(brandId)
  const chatId = telegramChatId()
  if (!token || !chatId) throw new Error('Telegram non configurato')
  const body: Record<string, unknown> = { chat_id: chatId, text }
  if (replyMarkup) body.reply_markup = replyMarkup
  await tgCall(token, 'sendMessage', body)
}

export async function sendVideoWithApprovalButtons(item: AgentQueueItem): Promise<void> {
  const token = telegramBotToken(item.brand)
  const chatId = telegramChatId()
  if (!token || !chatId) throw new Error('Telegram non configurato')
  const text = [
    '📥 Nuovo video in coda · Content Factory',
    '',
    `«${item.title}»`,
    item.topic ? `Argomento: ${item.topic}` : '',
    '',
    'Confermi questo video?',
  ]
    .filter(Boolean)
    .join('\n')
  const replyMarkup: ReplyMarkup = {
    inline_keyboard: [
      [
        { text: '✅ Sì, approvo', callback_data: `agent:approve:${item.id}` },
        { text: '🔄 Altro dalla coda', callback_data: `agent:next:${item.brand}:${item.id}` },
      ],
    ],
  }
  const videoRes = await fetch(item.videoUrl)
  if (!videoRes.ok) {
    await sendMessage(item.brand, text, replyMarkup)
    return
  }
  const blob = await videoRes.blob()
  const form = new FormData()
  form.append('chat_id', chatId)
  form.append('video', blob, 'video.mp4')
  form.append('caption', text.slice(0, 1000))
  form.append('supports_streaming', 'true')
  form.append('width', '1080')
  form.append('height', '1920')
  form.append('reply_markup', JSON.stringify(replyMarkup))
  await tgCall(token, 'sendVideo', form)
}

export async function answerCallback(brandId: BrandId, callbackQueryId: string, text: string, alert = false) {
  const token = telegramBotToken(brandId)
  if (!token) return
  await tgCall(token, 'answerCallbackQuery', {
    callback_query_id: callbackQueryId,
    text,
    show_alert: alert,
  })
}

export async function pollUpdates(brandId: BrandId, offset?: number) {
  const token = telegramBotToken(brandId)
  if (!token) return []
  const body: Record<string, unknown> = { timeout: 0, allowed_updates: ['message', 'callback_query'] }
  if (offset !== undefined) body.offset = offset
  const result = await tgCall(token, 'getUpdates', body)
  return Array.isArray(result) ? result : []
}

export async function testBot(brandId: BrandId): Promise<string> {
  await sendMessage(brandId, `✅ Test Content Factory · ${brandId}\nBot collegato correttamente.`)
  return 'ok'
}

/** Operazioni dashboard (client → server, senza token nel browser). */
export async function sendClientTelegramOp(
  brandId: BrandId,
  op: string,
  payload: Record<string, unknown>,
): Promise<{ ok: boolean; mode: 'live' | 'demo'; message?: string; result?: unknown }> {
  const token = telegramBotToken(brandId)
  const chatId = telegramChatId()
  if (!token || !chatId) {
    return { ok: true, mode: 'demo', message: 'Telegram non configurato (demo)' }
  }
  try {
    switch (op) {
      case 'sendMessage': {
        await sendMessage(brandId, String(payload.text ?? ''), payload.replyMarkup as ReplyMarkup | undefined)
        return { ok: true, mode: 'live' }
      }
      case 'sendVideo': {
        const videoUrl = String(payload.videoUrl ?? '')
        const caption = String(payload.caption ?? '')
        const replyMarkup = payload.replyMarkup as ReplyMarkup | undefined
        const res = await fetch(videoUrl)
        const blob = await res.blob()
        const form = new FormData()
        form.append('chat_id', chatId)
        form.append('video', blob, 'video.mp4')
        form.append('caption', caption.slice(0, 1000))
        form.append('supports_streaming', 'true')
        form.append('width', '1080')
        form.append('height', '1920')
        if (replyMarkup) form.append('reply_markup', JSON.stringify(replyMarkup))
        await tgCall(token, 'sendVideo', form)
        return { ok: true, mode: 'live' }
      }
      case 'sendPhoto': {
        const dataUrl = String(payload.dataUrl ?? '')
        const caption = String(payload.caption ?? '')
        const replyMarkup = payload.replyMarkup as ReplyMarkup | undefined
        const res = await fetch(dataUrl)
        const blob = await res.blob()
        const form = new FormData()
        form.append('chat_id', chatId)
        form.append('photo', blob, 'cover.jpg')
        form.append('caption', caption.slice(0, 1000))
        if (replyMarkup) form.append('reply_markup', JSON.stringify(replyMarkup))
        await tgCall(token, 'sendPhoto', form)
        return { ok: true, mode: 'live' }
      }
      case 'answerCallback': {
        await answerCallback(brandId, String(payload.callbackQueryId), String(payload.text ?? ''), Boolean(payload.alert))
        return { ok: true, mode: 'live' }
      }
      case 'test': {
        await testBot(brandId)
        return { ok: true, mode: 'live', message: 'Test inviato' }
      }
      default:
        return { ok: false, mode: 'demo', message: 'Operazione non supportata: ' + op }
    }
  } catch (e) {
    return { ok: false, mode: 'live', message: e instanceof Error ? e.message : 'errore Telegram' }
  }
}