import type { BrandId, TelegramAction, TelegramLogEntry, TikTokSchedule, VideoItem } from '../types'
import { formatBadge } from './platform-formats'
import { uid } from './format'
import { telegramClientOp, type TelegramUpdate } from './telegram-client'
import { getBrandTelegramBot } from './telegram-env'
import { BRANDS } from '../data/brands'
import { BEAUTY_ACCOUNT_STATS, BEAUTY_TIKTOK_ACCOUNT, PILOT_BRAND } from '../data/loop-scope'

export type TelegramReply = 'si' | 'no'

type ReplyMarkup = { inline_keyboard: { text: string; callback_data: string }[][] }

/** Step 1: Sì / No */
export const CONFIRM_KEYBOARD: ReplyMarkup = {
  inline_keyboard: [
    [
      { text: '✅ Sì', callback_data: 'cf:si' },
      { text: '❌ No', callback_data: 'cf:no' },
    ],
  ],
}

/** Step 2: Dove vuoi pubblicare? Solo TikTok attivo; IG/FB "Non connesso" (no-op). */
export const PLATFORM_KEYBOARD: ReplyMarkup = {
  inline_keyboard: [
    [{ text: 'TikTok (' + BEAUTY_TIKTOK_ACCOUNT + ')', callback_data: 'cf:tt' }],
    [{ text: 'Instagram (Non connesso · In arrivo)', callback_data: 'cf:na:ig' }],
    [{ text: 'Facebook (Non connesso · In arrivo)', callback_data: 'cf:na:fb' }],
  ],
}

/** Annulla pubblicazione (solo per pubblicazioni programmate, non per "Pubblica ora"). */
export function cancelKeyboard(videoId: string): ReplyMarkup {
  return { inline_keyboard: [[{ text: '❌ Annulla pubblicazione', callback_data: 'cancel_publish:' + videoId }]] }
}

export const CANCEL_CONFIRM_TEXT = "🛑 Pubblicazione annullata prima dell'uscita. Il video non verrà pubblicato su TikTok."

/** Step 2b: scelta orario dopo TikTok (nessuna cover/caption prima di questa scelta). */
export function timingKeyboard(bestLabel: string): ReplyMarkup {
  return {
    inline_keyboard: [
      [{ text: "⭐ Pubblica nell'orario migliore · " + bestLabel, callback_data: 'cf:best' }],
      [{ text: '⚡ Pubblica ora', callback_data: 'cf:now' }],
    ],
  }
}

export async function sendTelegramMessage(
  brandId: BrandId,
  text: string,
  replyMarkup?: ReplyMarkup,
): Promise<{ ok: boolean; description?: string }> {
  const r = await telegramClientOp(brandId, 'sendMessage', { text, replyMarkup })
  return { ok: r.ok, description: r.message }
}

async function sendTelegramVideo(
  brandId: BrandId,
  videoUrl: string,
  caption: string,
  replyMarkup?: ReplyMarkup,
): Promise<{ ok: boolean; description?: string }> {
  const r = await telegramClientOp(brandId, 'sendVideo', { videoUrl, caption, replyMarkup })
  return { ok: r.ok, description: r.message }
}

async function sendTelegramPhoto(
  brandId: BrandId,
  dataUrl: string,
  caption: string,
  replyMarkup?: ReplyMarkup,
): Promise<{ ok: boolean; description?: string }> {
  const r = await telegramClientOp(brandId, 'sendPhoto', { dataUrl, caption, replyMarkup })
  return { ok: r.ok, description: r.message }
}

export type { TelegramUpdate }
export { pollTelegramUpdates as fetchTelegramUpdates } from './telegram-client'

export async function answerTelegramCallback(brandId: BrandId, id: string, text: string, alert = false) {
  await telegramClientOp(brandId, 'answerCallback', { callbackQueryId: id, text, alert })
}

function liveBot(brandId: BrandId) {
  const bot = getBrandTelegramBot(brandId)
  return { bot, live: bot.status === 'connected' }
}

function short(s: string, n: number) {
  const t = (s || '').replace(/\s+/g, ' ').trim()
  return t.length > n ? t.slice(0, n - 1).trimEnd() + '…' : t
}

type SendOutcome = { ok: boolean; message: string; entry: TelegramLogEntry; mode: 'live' | 'demo' }

/**
 * STEP 1 — messaggio giornaliero: video + perché + numeri, poi Sì / No.
 * Nessuna cover/caption/hashtag TikTok qui: si generano solo allo Step 3.
 */
export async function sendTelegramDailyConfirm(video: VideoItem): Promise<SendOutcome> {
  const brand = BRANDS[video.brandId]
  const { bot, live } = liveBot(video.brandId)
  const text = [
    '🎬 ' + brand.name + ' · ' + bot.username + ' · anteprima master 9:16 (1080×1920)',
    '',
    '«' + video.title + '»',
    '',
    '🎯 Perché è stato creato: ' + short(video.whyCreated, 330),
    '📊 Note sui numeri recenti: ' + short(video.recentNumbers, 260),
    video.brandId === PILOT_BRAND ? '👤 ' + BEAUTY_TIKTOK_ACCOUNT + ': ' + BEAUTY_ACCOUNT_STATS : '',
    '',
    'Ti va bene questo video per oggi?',
    'Rispondi Sì oppure No (+ feedback per il rifacimento).',
  ]
    .filter((l, i, a) => l !== '' || a[i - 1] !== '')
    .join('\n')

  if (live) {
    try {
      let sent: { ok: boolean; description?: string } = { ok: false }
      if (video.videoUrl) {
        try {
          sent = await sendTelegramVideo(video.brandId, video.videoUrl, text, CONFIRM_KEYBOARD)
        } catch {
          sent = { ok: false }
        }
      }
      if (!sent.ok) sent = await sendTelegramMessage(video.brandId, text, CONFIRM_KEYBOARD)
      if (!sent.ok) throw new Error(sent.description || 'send failed')
      return {
        ok: true,
        message: 'Inviato via ' + bot.username + ' (live, Sì/No).',
        mode: 'live',
        entry: logEntry(video, text, 'live', null),
      }
    } catch (e) {
      return {
        ok: false,
        message: 'Invio ' + bot.username + ' fallito (' + (e instanceof Error ? e.message : 'errore') + ').',
        mode: 'demo',
        entry: logEntry(video, '[errore live]\n' + text, 'demo', null),
      }
    }
  }

  await new Promise((r) => setTimeout(r, 250))
  return {
    ok: true,
    message: 'Simulazione ' + bot.username + ' (manca token/chat in .env.local).',
    mode: 'demo',
    entry: logEntry(video, '[demo · ' + bot.username + ']\n[video: ' + (video.videoUrl || 'anteprima') + ']\n' + text + '\n[Sì] [No]', 'demo', null),
  }
}

/** STEP 2 — "Dove vuoi pubblicare?" (solo dopo Sì). Ancora nessuna cover/caption. */
export async function sendTelegramPlatformPrompt(video: VideoItem): Promise<SendOutcome> {
  const { bot, live } = liveBot(video.brandId)
  const text = 'Dove vuoi pubblicare?\n\n«' + video.title + '»\n\n• TikTok (' + BEAUTY_TIKTOK_ACCOUNT + ') — attivo\n• Instagram — Non connesso · In arrivo (' + formatBadge('instagram') + ')\n• Facebook — Non connesso · In arrivo (' + formatBadge('facebook') + ')'
  if (live) {
    try {
      const sent = await sendTelegramMessage(video.brandId, text, PLATFORM_KEYBOARD)
      if (!sent.ok) throw new Error(sent.description || 'send failed')
      return { ok: true, message: 'Chiesto "Dove vuoi pubblicare?" via ' + bot.username + ' (live).', mode: 'live', entry: logEntry(video, text, 'live', 'ask_platform') }
    } catch (e) {
      return { ok: false, message: 'Invio ' + bot.username + ' fallito (' + (e instanceof Error ? e.message : 'errore') + ').', mode: 'demo', entry: logEntry(video, '[errore live]\n' + text, 'demo', 'ask_platform') }
    }
  }
  return {
    ok: true,
    message: 'Dove vuoi pubblicare? (simulazione ' + bot.username + ').',
    mode: 'demo',
    entry: logEntry(video, '[demo · ' + bot.username + ']\n' + text + '\n[TikTok ' + BEAUTY_TIKTOK_ACCOUNT + '] [Instagram · Non connesso · In arrivo] [Facebook · Non connesso · In arrivo]', 'demo', 'ask_platform'),
  }
}

/** Step 2b — "Quando vuoi pubblicare?" (solo dopo TikTok). Ancora nessuna cover/caption. */
export async function sendTelegramTimingPrompt(video: VideoItem, bestLabel: string, reason?: string): Promise<SendOutcome> {
  const { bot, live } = liveBot(video.brandId)
  const text = 'Quando vuoi pubblicare su TikTok (' + BEAUTY_TIKTOK_ACCOUNT + ')?\n\n«' + video.title + '»\n\n⭐ Pubblica nell\'orario migliore — ' + bestLabel + (reason ? '\n    🧠 ' + reason : '') + '\n⚡ Pubblica ora — Adesso · pubblicazione immediata'
  const kb = timingKeyboard(bestLabel)
  if (live) {
    try {
      const sent = await sendTelegramMessage(video.brandId, text, kb)
      if (!sent.ok) throw new Error(sent.description || 'send failed')
      return { ok: true, message: 'Chiesto "Quando vuoi pubblicare?" via ' + bot.username + ' (live).', mode: 'live', entry: logEntry(video, text, 'live', 'ask_timing') }
    } catch (e) {
      return { ok: false, message: 'Invio ' + bot.username + ' fallito (' + (e instanceof Error ? e.message : 'errore') + ').', mode: 'demo', entry: logEntry(video, '[errore live]\n' + text, 'demo', 'ask_timing') }
    }
  }
  return {
    ok: true,
    message: 'Quando vuoi pubblicare? (simulazione ' + bot.username + ').',
    mode: 'demo',
    entry: logEntry(video, '[demo · ' + bot.username + ']\n' + text + '\n[Pubblica nell\'orario migliore · ' + bestLabel + '] [Pubblica ora]', 'demo', 'ask_timing'),
  }
}

/** Conferma di annullamento su Telegram. */
export async function sendTelegramCancelConfirm(video: VideoItem): Promise<SendOutcome> {
  const { bot, live } = liveBot(video.brandId)
  if (live) {
    try {
      const sent = await sendTelegramMessage(video.brandId, CANCEL_CONFIRM_TEXT)
      if (!sent.ok) throw new Error(sent.description || 'send failed')
      return { ok: true, message: 'Annullamento confermato via ' + bot.username + ' (live).', mode: 'live', entry: logEntry(video, CANCEL_CONFIRM_TEXT, 'live', 'cancel') }
    } catch (e) {
      return { ok: false, message: 'Conferma annullamento non inviata (' + (e instanceof Error ? e.message : 'errore') + ').', mode: 'demo', entry: logEntry(video, '[errore live]\n' + CANCEL_CONFIRM_TEXT, 'demo', 'cancel') }
    }
  }
  return { ok: true, message: 'Annullamento simulato ' + bot.username + ' (manca token/chat in .env.local).', mode: 'demo', entry: logEntry(video, '[demo · ' + bot.username + ']\n' + CANCEL_CONFIRM_TEXT, 'demo', 'cancel') }
}

export function formatScheduleIt(iso: string): string {
  try {
    return new Date(iso).toLocaleString('it-IT', {
      timeZone: 'Europe/Rome',
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      hour: '2-digit',
      minute: '2-digit',
    })
  } catch {
    return iso
  }
}

/** STEP 3 — riepilogo a Nicola dopo la programmazione TikTok (cover, caption, hashtag generati). */
export async function sendTelegramScheduleSummary(video: VideoItem, sch: TikTokSchedule): Promise<SendOutcome> {
  const { bot, live } = liveBot(video.brandId)
  const kb = sch.timing === 'best' && !sch.canceledAt ? cancelKeyboard(video.id) : undefined
  const text = [
    sch.timing === 'now' ? '✅ Pubblicazione immediata su TikTok' : '✅ Programmato su TikTok',
    '',
    '🎬 «' + video.title + '»',
    '👤 Account: ' + sch.account,
    '🕒 Quando: ' + (sch.timing === 'now' ? 'Adesso · pubblicazione immediata' : formatScheduleIt(sch.scheduledAt) + ' (ora italiana)'),
    ...(sch.slotReason ? ['🧠 Perché questo orario: ' + sch.slotReason] : []),
    '📐 Formato: 9:16 · 1080×1920 (master, così com’è)',
    '🖼️ Cover pronta (' + (sch.coverSource === 'video' ? 'frame a ' + sch.coverSec.toFixed(1) + 's' : 'grafica brand') + ')',
    '',
    '📝 Caption: ' + short(sch.caption.split('\n\n')[0] + ' ' + (sch.caption.split('\n\n')[1] || ''), 220),
    '#️⃣ ' + sch.hashtags.join(' '),
  ]
    .filter((l, i, arr) => l !== '' || arr[i - 1] !== '')
    .join('\n')

  if (live) {
    try {
      let sent: { ok: boolean; description?: string } = { ok: false }
      if (sch.coverDataUrl) {
        try {
          sent = await sendTelegramPhoto(video.brandId, sch.coverDataUrl, text, kb)
        } catch {
          sent = { ok: false }
        }
      }
      if (!sent.ok) sent = await sendTelegramMessage(video.brandId, text, kb)
      if (!sent.ok) throw new Error(sent.description || 'send failed')
      return { ok: true, message: 'Riepilogo inviato via ' + bot.username + ' (live).', mode: 'live', entry: logEntry(video, text, 'live', 'summary') }
    } catch (e) {
      return { ok: false, message: 'Riepilogo ' + bot.username + ' non inviato (' + (e instanceof Error ? e.message : 'errore') + ').', mode: 'demo', entry: logEntry(video, '[errore live]\n' + text, 'demo', 'summary') }
    }
  }
  return {
    ok: true,
    message: 'Riepilogo simulato ' + bot.username + ' (manca token/chat in .env.local).',
    mode: 'demo',
    entry: logEntry(video, '[demo · ' + bot.username + ']\n' + text + (kb ? '\n[❌ Annulla pubblicazione]' : ''), 'demo', 'summary'),
  }
}

/** Test ping da Collegamenti per un brand. */
export async function testBrandTelegramBot(
  brandId: BrandId,
): Promise<{ ok: boolean; message: string }> {
  const bot = getBrandTelegramBot(brandId)
  const brand = BRANDS[brandId]
  if (bot.status !== 'connected') {
    return {
      ok: false,
      message: `${brand.name}: Telegram server non configurato (variabili Vercel)`,
    }
  }
  try {
    const sent = await telegramClientOp(brandId, 'test', {})
    if (!sent.ok) return { ok: false, message: `${bot.username}: ${sent.message}` }
    return { ok: true, message: `Test inviato da ${bot.username}.` }
  } catch (e) {
    return {
      ok: false,
      message: `${bot.username}: ${e instanceof Error ? e.message : 'errore rete'}`,
    }
  }
}

function logEntry(
  video: VideoItem,
  text: string,
  mode: 'live' | 'demo',
  action: TelegramAction = null,
): TelegramLogEntry {
  return {
    id: uid('tg'),
    at: new Date().toISOString(),
    videoId: video.id,
    brandId: video.brandId,
    direction: 'outbound',
    text,
    action,
    mode,
  }
}

export function parseTelegramReply(raw: string): { action: TelegramReply; note: string } | null {
  const t = raw.trim().toLowerCase()
  if (/^(s[iì]|si|yes|ok|accetto)\b/.test(t)) return { action: 'si', note: '' }
  if (/^(no|rifiuta|modifica)/.test(t)) {
    return { action: 'no', note: raw.replace(/^(no|rifiuta|modifica)[:\s-]*/i, '').trim() }
  }
  return null
}
