import { useSyncExternalStore } from 'react'
import { BEAUTY_TIKTOK_ACCOUNT } from '../data/loop-scope'
import { uid } from './format'
import { sendTelegramMessage } from './telegram-api'
import { getBrandTelegramBot, getTelegramChatId } from './telegram-env'
import type { BrandId, VideoItem } from '../types'

// ───────────────────────── Tipi ─────────────────────────

export type QueueStatus = 'In coda' | 'Consigliato su Telegram' | 'Programmato' | 'Pubblicato' | 'Scartato'

export interface QueuedVideo {
  id: string
  brandId: BrandId
  title: string
  /** Breve descrizione (hook / cosa racconta il video) */
  description: string
  /** Cover generata (data URL / path). Se assente si usa un frame del video. */
  thumbnailUrl?: string
  videoUrl?: string
  createdAt: string
  topic: string
  style: string
  hookType: string
  status: QueueStatus
  /** Video collegato in FactoryState.videos (flusso Sì → piattaforma → orario) */
  sourceVideoId?: string
  recommendedAt?: string
}

export type NewQueuedVideo = Omit<QueuedVideo, 'id' | 'createdAt' | 'status' | 'topic' | 'style' | 'hookType'> &
  Partial<Pick<QueuedVideo, 'id' | 'createdAt' | 'status' | 'topic' | 'style' | 'hookType'>>

// ───────────────────────── Persistenza (cf_video_queue_v1) ─────────────────────────

export const QUEUE_STORAGE_KEY = 'cf_video_queue_v1'

/** Il vecchio video 3D di test (POC) non deve MAI rientrare in coda. */
function isLegacyPoc(q: QueuedVideo): boolean {
  return q.sourceVideoId === 'vid-bs-3d-poc' || (q.videoUrl ?? '').includes('beauty-suite-video3d-poc')
}
const QUEUE_EVENT = 'cf-video-queue'
const EMPTY: QueuedVideo[] = []
let cacheRaw: string | null | undefined
let cacheVal: QueuedVideo[] = EMPTY

/** Legge la coda (parte sempre vuota: nessun video demo). Riferimento stabile finché il contenuto non cambia. */
export function loadQueue(): QueuedVideo[] {
  try {
    const raw = localStorage.getItem(QUEUE_STORAGE_KEY)
    if (raw === cacheRaw) return cacheVal
    cacheRaw = raw
    const parsed: unknown = raw ? JSON.parse(raw) : []
    cacheVal = Array.isArray(parsed) ? (parsed as QueuedVideo[]).filter((q) => q && typeof q.id === 'string' && !isLegacyPoc(q)) : EMPTY
    if (!cacheVal.length) cacheVal = EMPTY
  } catch {
    cacheVal = EMPTY
  }
  return cacheVal
}

function saveQueue(items: QueuedVideo[]): void {
  try {
    localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(items))
  } catch {
    /* storage non disponibile */
  }
  window.dispatchEvent(new Event(QUEUE_EVENT))
}

function subscribe(cb: () => void): () => void {
  window.addEventListener(QUEUE_EVENT, cb)
  window.addEventListener('storage', cb)
  return () => {
    window.removeEventListener(QUEUE_EVENT, cb)
    window.removeEventListener('storage', cb)
  }
}

/** Hook reattivo: la sezione "In coda" si aggiorna live quando la coda cambia. */
export function useVideoQueue(): QueuedVideo[] {
  return useSyncExternalStore(subscribe, loadQueue, () => EMPTY)
}

/** ISO dell'ultima raccomandazione inviata su Telegram e ancora senza risposta (serve al listener). */
export function useQueueRecommendationAt(): string | null {
  const q = useVideoQueue()
  return q.find((v) => v.status === 'Consigliato su Telegram')?.recommendedAt ?? null
}

// ───────────────────────── Classificazione (topic · stile · hook) ─────────────────────────

const TOPICS: { label: string; re: RegExp }[] = [
  { label: 'No-show & reminder', re: /no.?show|remind|whatsapp|disdett/i },
  { label: 'Agenda & prenotazioni', re: /agenda|prenot|appuntament|slot/i },
  { label: 'Prezzi & pacchetti', re: /prezz|listino|pacchett|margin|sconti/i },
  { label: 'KPI & dashboard', re: /kpi|dashboard|metric|numeri|fatturat/i },
  { label: 'Gift card & fidelizzazione', re: /gift|regal|fedelt|fidelizz/i },
]

export function classifyTopic(text: string): string {
  return TOPICS.find((t) => t.re.test(text))?.label ?? 'Generale'
}

export function classifyStyle(format: string): string {
  if (/3d/i.test(format)) return 'Video 3D'
  if (/infograf/i.test(format)) return 'Infografica'
  if (/motion|2d/i.test(format)) return 'Motion 2D'
  if (/split|confronto/i.test(format)) return 'Confronto split'
  if (/parlat|camera|talking/i.test(format)) return 'Parlato in camera'
  return 'Altro'
}

export function classifyHook(hook: string): string {
  const h = hook.trim()
  if (/\?\s*$/.test(h) || /^(come|perch[eé]|quanto|quante|sai|hai)\b/i.test(h)) return 'Domanda'
  if (/\b\d+\b/.test(h)) return 'Numero / lista'
  if (/\b(non|niente|mai|stop|basta)\b/i.test(h)) return 'Pain / negazione'
  return 'Affermazione'
}

export function describeVideoItem(v: VideoItem): { topic: string; style: string; hookType: string } {
  return {
    topic: classifyTopic([v.title, v.hook, v.angle, v.problemB2B].join(' ')),
    style: classifyStyle(v.format),
    hookType: classifyHook(v.hook || v.title),
  }
}

// ───────────────────────── Operazioni sulla coda ─────────────────────────

export function enqueueVideo(input: NewQueuedVideo): QueuedVideo {
  const items = loadQueue()
  const dup = input.sourceVideoId ? items.find((q) => q.sourceVideoId === input.sourceVideoId) : undefined
  if (dup) return dup
  const text = input.title + ' ' + input.description
  const item: QueuedVideo = {
    id: input.id ?? uid('q'),
    brandId: input.brandId,
    title: input.title,
    description: input.description,
    thumbnailUrl: input.thumbnailUrl,
    videoUrl: input.videoUrl,
    createdAt: input.createdAt ?? new Date().toISOString(),
    topic: input.topic ?? classifyTopic(text),
    style: input.style ?? 'Altro',
    hookType: input.hookType ?? classifyHook(input.description || input.title),
    status: input.status ?? 'In coda',
    sourceVideoId: input.sourceVideoId,
  }
  saveQueue([item, ...items])
  return item
}

export function enqueueFromVideoItem(v: VideoItem): QueuedVideo {
  const d = describeVideoItem(v)
  return enqueueVideo({
    brandId: v.brandId,
    title: v.title,
    description: v.hook || v.problemB2B,
    thumbnailUrl: v.tiktokSchedule?.coverDataUrl,
    videoUrl: v.videoUrl,
    createdAt: v.createdAt,
    sourceVideoId: v.id,
    ...d,
  })
}

export function updateQueueStatus(id: string, status: QueueStatus, extra?: Partial<QueuedVideo>): void {
  const items = loadQueue()
  if (!items.some((q) => q.id === id)) return
  saveQueue(items.map((q) => (q.id === id ? { ...q, ...extra, status } : q)))
}

/**
 * Allinea la coda ai video reali dell'app: ogni video Beauty Suite generato (ha il file o è in revisione/pronto)
 * e non ancora programmato/pubblicato entra in "In coda"; stati e voci orfane vengono aggiornati.
 */
export function syncQueueWithVideos(videos: VideoItem[]): void {
  const own = videos.filter((v) => v.brandId === 'beauty-suite')
  const byId = new Map(own.map((v) => [v.id, v]))
  const items = loadQueue()
  let changed = false
  const next: QueuedVideo[] = []
  for (const q of items) {
    if (!q.sourceVideoId) {
      next.push(q)
      continue
    }
    const v = byId.get(q.sourceVideoId)
    if (!v) {
      changed = true // video rimosso dall'app → fuori anche dalla coda
      continue
    }
    let status = q.status
    if (v.status === 'published' || v.platforms.tiktok.status === 'published') status = 'Pubblicato'
    else if ((v.tiktokSchedule && !v.tiktokSchedule.canceledAt) || v.platforms.tiktok.status === 'scheduled') status = 'Programmato'
    else if (v.status === 'revision') status = 'Scartato'
    else if (q.status === 'Programmato' || q.status === 'Pubblicato') status = 'In coda'
    const cover = v.tiktokSchedule?.coverDataUrl ?? q.thumbnailUrl
    if (status !== q.status || cover !== q.thumbnailUrl) changed = true
    next.push({ ...q, status, thumbnailUrl: cover })
  }
  const known = new Set(next.map((q) => q.sourceVideoId).filter(Boolean))
  const fresh = own
    .filter((v) => !known.has(v.id))
    .filter((v) => v.status !== 'published' && (!v.tiktokSchedule || !!v.tiktokSchedule.canceledAt) && v.platforms.tiktok.status !== 'published')
    .filter((v) => v.videoUrl || v.status === 'in_review' || v.status === 'ready')
    .filter((v) => v.status !== 'revision')
  if (!changed && !fresh.length) return
  const added = fresh.map((v): QueuedVideo => {
    const d = describeVideoItem(v)
    return {
      id: uid('q'),
      brandId: v.brandId,
      title: v.title,
      description: v.hook || v.problemB2B,
      thumbnailUrl: v.tiktokSchedule?.coverDataUrl,
      videoUrl: v.videoUrl,
      createdAt: v.createdAt,
      status: 'In coda',
      sourceVideoId: v.id,
      ...d,
    }
  })
  saveQueue([...added, ...next])
}

// ───────────────────────── Raccomandazione basata sulle analytics ─────────────────────────

export const QUEUE_BOT = '@beautysuite_cf_bot'

interface PastPerf {
  topic: string
  style: string
  hookType: string
  perf: number
}

type Dim = 'topic' | 'style' | 'hookType'
const DIM_WEIGHT: Record<Dim, number> = { topic: 0.4, style: 0.3, hookType: 0.3 }
const DIM_LABEL: Record<Dim, string> = { topic: 'tema', style: 'stile', hookType: 'hook' }

/** Base B2B beauty quando non ci sono ancora video pubblicati con dati reali. */
const BASELINE: Record<Dim, Record<string, number>> = {
  topic: {
    'No-show & reminder': 1.25,
    'Agenda & prenotazioni': 1.2,
    'Prezzi & pacchetti': 1.05,
    'Gift card & fidelizzazione': 1.0,
    'KPI & dashboard': 0.95,
    Generale: 0.9,
  },
  style: { 'Video 3D': 1.15, Infografica: 1.05, 'Motion 2D': 1.0, 'Confronto split': 1.0, 'Parlato in camera': 0.95, Altro: 0.9 },
  hookType: { Domanda: 1.15, 'Pain / negazione': 1.1, 'Numero / lista': 1.05, Affermazione: 0.95 },
}

function pastPerf(v: VideoItem): PastPerf {
  const a = v.analytics
  const likes = (a as unknown as { likes?: { value?: number } }).likes?.value ?? 0
  const views = a.views.value
  // performance = visualizzazioni + peso 10× alle azioni di engagement (mi piace, salvataggi, condivisioni, commenti)
  const engagement = likes + a.saves.value + a.shares.value + a.commentCount
  return { ...describeVideoItem(v), perf: views + engagement * 10 }
}

export interface RankedQueued {
  video: QueuedVideo
  score: number
  /** Fattori che hanno pesato di più: [dimensione, valore, indice vs media] */
  factors: { dim: Dim; value: string; index: number }[]
}

export interface TelegramRecommendationPayload {
  bot: typeof QUEUE_BOT
  queueItemId: string
  text: string
  videoUrl?: string
  replyMarkup: { inline_keyboard: { text: string; callback_data: string }[][] }
  /** Regola ferrea: mai pubblicazione automatica, conferma sempre di Nicola. */
  autoPublish: false
}

export interface QueueRecommendation {
  recommended: QueuedVideo
  ranked: RankedQueued[]
  reason: string
  basedOnData: boolean
  pastCount: number
  telegram: TelegramRecommendationPayload
}

const clampIdx = (n: number) => Math.round(n * 100) / 100

/**
 * Valuta i video in coda contro la performance dei video già pubblicati (views + engagement per tema, stile, hook)
 * e consiglia il migliore. Senza storico usa la base B2B beauty e lo dichiara. Non pubblica nulla.
 * @param afterId se presente, restituisce il successivo in classifica (bottone "Altro dalla coda"), con giro ciclico.
 */
export function recommendNextQueuedVideo(
  queuedVideos: QueuedVideo[],
  pastPublishedVideos: VideoItem[],
  afterId?: string,
): QueueRecommendation | null {
  const candidates = queuedVideos.filter((q) => q.status === 'In coda' || q.status === 'Consigliato su Telegram')
  if (!candidates.length) return null

  const past = pastPublishedVideos.filter((v) => v.analytics.views.value > 0).map(pastPerf)
  const basedOnData = past.length > 0
  const overall = basedOnData ? past.reduce((a, p) => a + p.perf, 0) / past.length : 1

  const idx = (dim: Dim, value: string): number => {
    if (!basedOnData) return BASELINE[dim][value] ?? 1
    const grp = past.filter((p) => p[dim] === value)
    if (!grp.length) return 1 // nessun dato su questo valore: neutro
    const avg = grp.reduce((a, p) => a + p.perf, 0) / grp.length
    return overall > 0 ? avg / overall : 1
  }

  const ranked: RankedQueued[] = candidates
    .map((video) => {
      const factors = (['topic', 'style', 'hookType'] as Dim[]).map((dim) => ({ dim, value: video[dim], index: idx(dim, video[dim]) }))
      const score = factors.reduce((a, f) => a + f.index * DIM_WEIGHT[f.dim], 0)
      return { video, score: clampIdx(score), factors }
    })
    .sort((a, b) => b.score - a.score || a.video.createdAt.localeCompare(b.video.createdAt))

  let pos = 0
  if (afterId) {
    const i = ranked.findIndex((r) => r.video.id === afterId)
    pos = i >= 0 ? (i + 1) % ranked.length : 0
  }
  const pick = ranked[pos]
  const best = [...pick.factors].sort((a, b) => b.index - a.index)[0]
  const pct = Math.round((best.index - 1) * 100)

  let reason: string
  if (basedOnData) {
    const strong = pick.factors
      .filter((f) => f.index > 1.05)
      .sort((a, b) => b.index - a.index)
      .slice(0, 2)
      .map((f) => DIM_LABEL[f.dim] + ' «' + f.value + '» (' + (Math.round((f.index - 1) * 100) >= 0 ? '+' : '') + Math.round((f.index - 1) * 100) + '% rispetto alla media)')
    reason = strong.length
      ? 'Nei tuoi ' + past.length + ' video pubblicati hanno reso meglio: ' + strong.join(' e ') + '.'
      : 'Nei tuoi ' + past.length + ' video pubblicati nessun suo elemento spicca: è il più vicino alla media, quindi è la scelta più sicura.'
  } else {
    reason =
      'Non ci sono ancora video pubblicati con dati: uso la base B2B beauty, dove ' +
      DIM_LABEL[best.dim] + ' «' + best.value + '» funziona di solito meglio' + (pct > 0 ? ' (+' + pct + '% sulla media di settore)' : '') + '.'
  }
  if (afterId) reason = 'Alternativa dalla coda (n. ' + (pos + 1) + ' su ' + ranked.length + '). ' + reason

  const v = pick.video
  const text = [
    '📥 Dalla coda ti consiglio questo video:',
    '',
    '«' + v.title + '»',
    v.description,
    '',
    'Perché: ' + reason,
    '',
    'Tema: ' + v.topic + ' · Stile: ' + v.style + ' · Hook: ' + v.hookType,
    'Non pubblico nulla senza il tuo ok (TikTok ' + BEAUTY_TIKTOK_ACCOUNT + ').',
  ].join('\n')

  return {
    recommended: v,
    ranked,
    reason,
    basedOnData,
    pastCount: past.length,
    telegram: {
      bot: QUEUE_BOT,
      queueItemId: v.id,
      text,
      videoUrl: v.videoUrl,
      replyMarkup: {
        inline_keyboard: [
          [
            { text: '✅ Sì, approvo questo', callback_data: 'cf:q:ok:' + v.id },
            { text: '🔄 Altro dalla coda', callback_data: 'cf:q:next:' + v.id },
          ],
        ],
      },
      autoPublish: false,
    },
  }
}

export function pastPublished(videos: VideoItem[]): VideoItem[] {
  return videos.filter((v) => v.brandId === 'beauty-suite' && (v.status === 'published' || v.platforms.tiktok.status === 'published'))
}

// ───────────────────────── Invio su Telegram + callback ─────────────────────────

export interface QueueSendResult {
  ok: boolean
  mode: 'live' | 'demo'
  message: string
}

/** Invia a Nicola la raccomandazione con i due bottoni. Marca la voce "Consigliato su Telegram". Non programma né pubblica. */
export async function sendQueueRecommendation(rec: QueueRecommendation): Promise<QueueSendResult> {
  const bot = getBrandTelegramBot('beauty-suite')
  const chatId = getTelegramChatId()
  const live = bot.status === 'connected' && !!bot.botToken && !!chatId
  const now = new Date().toISOString()
  // un solo video "consigliato" alla volta: i precedenti tornano in coda
  const items = loadQueue()
  saveQueue(
    items.map((q) =>
      q.id === rec.recommended.id
        ? { ...q, status: 'Consigliato su Telegram' as const, recommendedAt: now }
        : q.status === 'Consigliato su Telegram'
          ? { ...q, status: 'In coda' as const, recommendedAt: undefined }
          : q,
    ),
  )
  if (!live) return { ok: true, mode: 'demo', message: 'Simulazione ' + QUEUE_BOT + ': raccomandazione pronta (Telegram non connesso).' }
  const sent = await sendTelegramMessage(bot.botToken, chatId, rec.telegram.text, rec.telegram.replyMarkup)
  if (!sent.ok) {
    updateQueueStatus(rec.recommended.id, 'In coda', { recommendedAt: undefined })
    return { ok: false, mode: 'live', message: 'Invio Telegram fallito: ' + (sent.description ?? 'errore') }
  }
  return { ok: true, mode: 'live', message: 'Consiglio inviato a Nicola su ' + QUEUE_BOT + '. Attendo la sua conferma.' }
}

export interface QueueCallbackResult {
  /** Testo breve di risposta al tocco del bottone */
  answer: string
  /** Se Nicola ha approvato: video (FactoryState) da portare allo step "Dove vuoi pubblicare?" — mai pubblicazione diretta */
  approveVideoId?: string
}

/** Gestisce i callback cf:q:ok:<id> e cf:q:next:<id>. */
export async function handleQueueCallback(data: string, videos: VideoItem[]): Promise<QueueCallbackResult> {
  const [, , action, ...rest] = data.split(':')
  const id = rest.join(':')
  const queue = loadQueue()
  const item = queue.find((q) => q.id === id)
  if (!item) return { answer: 'Video non più in coda' }
  if (action === 'ok') {
    if (!item.sourceVideoId || !videos.some((v) => v.id === item.sourceVideoId)) {
      return { answer: 'Video non collegato all’app: aprilo dalla dashboard' }
    }
    updateQueueStatus(item.id, 'In coda', { recommendedAt: undefined })
    return { answer: 'Approvato: scegli dove pubblicare', approveVideoId: item.sourceVideoId }
  }
  if (action === 'next') {
    const rec = recommendNextQueuedVideo(queue, pastPublished(videos), item.id)
    if (!rec || rec.recommended.id === item.id) return { answer: 'Nessun altro video in coda' }
    await sendQueueRecommendation(rec)
    return { answer: 'Ecco un altro video dalla coda' }
  }
  return { answer: 'Comando non riconosciuto' }
}
