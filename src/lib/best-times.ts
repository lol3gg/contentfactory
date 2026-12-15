import type {
  BestTimeSlot,
  BrandId,
  FrequencyPlan,
  OptimizationPlan,
  PlatformId,
  SlotMode,
  VideoItem,
  WeekdayScore,
} from '../types'

const BASE: Record<PlatformId, { window: string; label: string }[]> = {
  instagram: [
    { window: '08:00–09:00', label: 'Mattina operativa' },
    { window: '12:30–13:30', label: 'Pausa pranzo' },
    { window: '18:30–20:00', label: 'Sera scroll' },
  ],
  tiktok: [
    { window: '07:30–08:30', label: 'Early scroll' },
    { window: '12:00–13:00', label: 'Midday' },
    { window: '19:00–21:00', label: 'Prime evening' },
  ],
  facebook: [
    { window: '09:00–10:30', label: 'Mattina business' },
    { window: '13:00–14:00', label: 'Post-pranzo' },
    { window: '17:30–19:00', label: 'Fine giornata' },
  ],
}

const WEEKDAY_ABBR = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'] as const

/** Analizza i video del brand e propone fasce ottimali (demo deterministica arricchita dai dati). */
export function computeBestTimes(brandId: BrandId, videos: VideoItem[]): BestTimeSlot[] {
  const own = videos.filter((v) => v.brandId === brandId)
  const published = own.filter((v) => v.status === 'published' || v.status === 'ready')
  const avgViews =
    published.reduce((a, v) => a + (v.analytics.views.value || 0), 0) / Math.max(1, published.length)

  const boost = avgViews > 1500 ? 8 : avgViews > 800 ? 4 : 0
  const slots: BestTimeSlot[] = []

  ;(Object.keys(BASE) as PlatformId[]).forEach((platform, pi) => {
    BASE[platform].forEach((slot, si) => {
      const score = Math.min(98, 62 + boost + (2 - si) * 9 + pi)
      slots.push({
        platform,
        label: slot.label,
        window: slot.window,
        score,
        reason:
          published.length === 0
            ? `Baseline ${brandId}: pochi dati pubblicati — stima editoriale B2B. [demo]`
            : `Basato su ${published.length} video del brand · media views ${Math.round(avgViews)}. Fascia #${si + 1} per ${platform}. [demo]`,
        demo: true,
      })
    })
  })

  const merged = brandId === 'beauty-suite' ? [...slots.filter((s) => s.platform !== 'tiktok'), ...smartTikTokSlots()] : slots
  return merged.sort((a, b) => b.score - a.score)
}

export function topSlotPerPlatform(slots: BestTimeSlot[]): Record<PlatformId, BestTimeSlot> {
  const out = {} as Record<PlatformId, BestTimeSlot>
  for (const p of ['instagram', 'tiktok', 'facebook'] as PlatformId[]) {
    out[p] = slots.filter((s) => s.platform === p).sort((a, b) => b.score - a.score)[0]
  }
  return out
}

export function computeWeekdayScores(brandId: BrandId, videos: VideoItem[]): WeekdayScore[] {
  const own = videos.filter((v) => v.brandId === brandId && v.status === 'published')
  return WEEKDAY_ABBR.map((day, i) => {
    const base = 55 + ((brandId.length + i * 7) % 30)
    const bump = own.length > 2 && i < 5 ? 12 : i >= 5 ? -8 : 0
    return {
      day,
      score: Math.max(20, Math.min(96, base + bump)),
      reason: i < 5 ? 'Giorni lavorativi B2B più forti' : 'Weekend: scroll più consumer, meno B2B',
      demo: true as const,
    }
  }).sort((a, b) => b.score - a.score)
}

export function computeFrequencyPlan(brandId: BrandId, videos: VideoItem[]): FrequencyPlan {
  const own = videos.filter((v) => v.brandId === brandId)
  const published = own.filter((v) => v.status === 'published')
  const avgViews =
    published.reduce((a, v) => a + v.analytics.views.value, 0) / Math.max(1, published.length)
  const avgCompletion =
    published.reduce((a, v) => a + v.analytics.completionRate.value, 0) / Math.max(1, published.length)
  const avgEng =
    published.reduce(
      (a, v) => a + (v.analytics.saves.value + v.analytics.shares.value + v.analytics.commentCount),
      0,
    ) / Math.max(1, published.length)

  const strong = avgViews >= 1200 && avgCompletion >= 38 && avgEng >= 40
  const weak = avgViews > 0 && (avgViews < 600 || avgCompletion < 28)

  if (strong) {
    return {
      recommended: 2,
      reason: `Performance forti (media ~${Math.round(avgViews)} views, completamento ~${Math.round(avgCompletion)}%) → 2 video/giorno.`,
      demo: true,
    }
  }
  if (weak) {
    return {
      recommended: 1,
      reason: `Performance in calo (media ~${Math.round(avgViews)} views) → riduci a 1 video/giorno e rafforza hook.`,
      demo: true,
    }
  }
  return {
    recommended: 1,
    reason: `Dati intermedi / pochi sample su ${brandId} → resta a 1 video/giorno finché il target score non sale.`,
    demo: true,
  }
}

export function suggestNextImprove(brandId: BrandId, videos: VideoItem[]): string {
  const own = videos.filter((v) => v.brandId === brandId)
  const published = own.filter((v) => v.status === 'published')
  if (!published.length) return 'Primo ciclo: hook nei 2s + pain B2B concreto + durata 30–35s.'

  const avgWatch =
    published.reduce((a, v) => a + v.analytics.watchTimeSec.value, 0) / published.length
  const avgComp =
    published.reduce((a, v) => a + v.analytics.completionRate.value, 0) / published.length
  const avgCtr =
    published.reduce((a, v) => a + v.analytics.profileCtr.value, 0) / published.length

  if (avgComp < 35) return 'Migliora ritmo e taglia i secondi morti — completamento sotto media.'
  if (avgWatch < 12) return 'Rafforza l’hook nei primi 2 secondi — watch time basso.'
  if (avgCtr < 2) return 'CTA più chiara verso profilo / DM B2B — CTR profilo debole.'
  return 'Tema più verticale sul target clienti B2B del brand — raddoppia i segnali di nicchia.'
}

export function computeOptimizationPlan(brandId: BrandId, videos: VideoItem[]): OptimizationPlan {
  const slots = computeBestTimes(brandId, videos)
  return {
    topSlots: topSlotPerPlatform(slots),
    weekdays: computeWeekdayScores(brandId, videos),
    frequency: computeFrequencyPlan(brandId, videos),
    nextImprove: suggestNextImprove(brandId, videos),
    allSlots: slots,
  }
}

// ───────── Optimization logic (frequenza, giorni migliori, cosa migliorare) ─────────

export const WEEKDAY_NAMES = ['Domenica', 'Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato']

/** Baseline B2B per giorno della settimana (0 = domenica), arricchita dai video pubblicati. */
const WEEKDAY_BASE: Record<BrandId, number[]> = {
  'beauty-suite': [40, 78, 86, 74, 82, 66, 48],
  'manny-flow': [38, 88, 80, 76, 72, 62, 34],
  devology: [42, 84, 82, 88, 78, 64, 40],
}

export function bestWeekdays(brandId: BrandId, videos: VideoItem[]): { day: string; score: number }[] {
  const scores = [...WEEKDAY_BASE[brandId]]
  for (const v of videos.filter((x) => x.brandId === brandId && x.analytics.views.value > 0)) {
    const d = new Date(v.createdAt).getDay()
    scores[d] += Math.min(10, Math.round(v.analytics.views.value / 400))
  }
  return scores
    .map((score, d) => ({ day: WEEKDAY_NAMES[d], score: Math.min(99, score) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
}

export const STRONG_VIEWS_THRESHOLD = 1600

export interface FrequencyAdvice {
  perDay: 1 | 2
  avgViews: number
  avgCompletionDeltaPt: number
  reason: string
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)

export function recommendFrequency(brandId: BrandId, videos: VideoItem[]): FrequencyAdvice {
  const perf = videos.filter((v) => v.brandId === brandId && v.analytics.views.value > 0)
  if (!perf.length) {
    return {
      perDay: 1,
      avgViews: 0,
      avgCompletionDeltaPt: 0,
      reason: 'Nessun dato di performance: parti con 1 video/giorno finché non ci sono numeri. [demo]',
    }
  }
  const avgViews = Math.round(mean(perf.map((v) => v.analytics.views.value)))
  const delta = Math.round(mean(perf.map((v) => v.analytics.completionRate.value - v.analytics.completionRate.brandAvg)) * 10) / 10
  const strong = avgViews >= STRONG_VIEWS_THRESHOLD && delta >= -3
  const sign = delta >= 0 ? '+' : ''
  return {
    perDay: strong ? 2 : 1,
    avgViews,
    avgCompletionDeltaPt: delta,
    reason: strong
      ? `Views medie ${avgViews.toLocaleString('it-IT')} (soglia ${STRONG_VIEWS_THRESHOLD.toLocaleString('it-IT')}) e completamento ${sign}${delta} pt vs media brand: performance forti, puoi scalare a 2 video/giorno. [demo]`
      : `Views medie ${avgViews.toLocaleString('it-IT')} sotto la soglia di ${STRONG_VIEWS_THRESHOLD.toLocaleString('it-IT')} (completamento ${sign}${delta} pt): meglio 1 video/giorno di qualità finché hook e ritmo non migliorano. [demo]`,
  }
}

export interface ImprovementHint {
  area: 'hook' | 'ritmo' | 'tema' | 'durata'
  status: 'ok' | 'fix'
  text: string
}

export function improvementHints(brandId: BrandId, videos: VideoItem[]): ImprovementHint[] {
  const own = videos.filter((v) => v.brandId === brandId)
  const perf = own.filter((v) => v.analytics.views.value > 0)
  if (!perf.length) {
    return [
      { area: 'hook', status: 'fix', text: 'Nessun dato: testa un hook con numero o costo shock nei primi 2 secondi.' },
      { area: 'ritmo', status: 'fix', text: 'Cambio visivo ogni ~3 secondi per tenere il completamento.' },
      { area: 'tema', status: 'fix', text: 'Scegli un pain B2B misurabile e specifico per il target.' },
      { area: 'durata', status: 'ok', text: 'Resta tra 30 e 35 secondi.' },
    ]
  }
  const viewsDelta = Math.round(mean(perf.map((v) => v.analytics.views.deltaPct)))
  const compDelta = Math.round(mean(perf.map((v) => v.analytics.completionRate.value - v.analytics.completionRate.brandAvg)) * 10) / 10
  const watchDelta = mean(perf.map((v) => v.analytics.watchTimeSec.value - v.analytics.watchTimeSec.brandAvg))
  const ctrDelta = Math.round(mean(perf.map((v) => v.analytics.profileCtr.value - v.analytics.profileCtr.brandAvg)) * 10) / 10
  const avgDur = Math.round(mean(own.map((v) => v.durationSec)))
  const sg = (n: number) => (n >= 0 ? '+' : '') + n
  return [
    viewsDelta < 0
      ? { area: 'hook', status: 'fix', text: `Hook sotto media (${sg(viewsDelta)}% views vs media brand): apri con numero/costo shock nei primi 2s.` }
      : { area: 'hook', status: 'ok', text: `Hook sopra media (${sg(viewsDelta)}% views): mantieni la struttura Pain → numero nei primi 2s.` },
    compDelta < 0 || watchDelta < 0
      ? { area: 'ritmo', status: 'fix', text: `Completamento ${sg(compDelta)} pt vs media: taglia una scena centrale e cambia visual ogni ~3s.` }
      : { area: 'ritmo', status: 'ok', text: `Ritmo efficace (completamento ${sg(compDelta)} pt vs media): non allungare le scene.` },
    ctrDelta < 0
      ? { area: 'tema', status: 'fix', text: `CTR profilo ${sg(ctrDelta)} pt sotto media: rendi il problema più specifico per il target.` }
      : { area: 'tema', status: 'ok', text: `Il tema porta click al profilo (${sg(ctrDelta)} pt): prioritizza temi simili.` },
    avgDur > 33
      ? { area: 'durata', status: 'fix', text: `Durata media ${avgDur}s: scendi a 28–30s per alzare il completamento.` }
      : { area: 'durata', status: 'ok', text: `Durata media ${avgDur}s: nel range 30–35s consigliato.` },
  ]
}

/** Prossima occorrenza (ISO) dell'inizio di una finestra tipo "08:00–09:00". */
export function nextSlotDate(window: string, from: Date = new Date()): string {
  const [h, m] = window.split('–')[0].split(':').map(Number)
  const d = new Date(from)
  d.setHours(h || 0, m || 0, 0, 0)
  if (d.getTime() <= from.getTime()) d.setDate(d.getDate() + 1)
  return d.toISOString()
}

/* ------------------------------------------------------------------ */
/* Smart Timing @beautysuite01 · apprendimento multi-giorno (A/B)      */
/* ------------------------------------------------------------------ */

export type { SlotMode }
export const SMART_TIMING_KEY = 'cf_smart_timing_v1'
export const MIN_SLOT_SAMPLES = 2
/** Ogni N-esima programmazione è un test A/B su uno slot ancora poco campionato. */
export const EXPLORE_EVERY = 3

export const CANDIDATE_SLOTS = [
  { start: '08:30', window: '08:30–09:30', label: 'Mattina titolari', prior: 0.6 },
  { start: '12:30', window: '12:30–13:30', label: 'Pausa pranzo', prior: 0.8 },
  { start: '18:30', window: '18:30–19:30', label: 'Chiusura cabina', prior: 0.9 },
  { start: '20:30', window: '20:30–21:30', label: 'Picco serale B2B', prior: 0.75 },
] as const

export const SLOT_MODE_LABEL: Record<SlotMode, string> = {
  'data-driven': 'Slot top per performance',
  'ab-exploration': 'Test A/B',
  baseline: 'Baseline (priori B2B beauty Italia)',
}

export interface SlotStat {
  samples: number
  views: number
  likes: number
  comments: number
  shares: number
  perf: number
}

export interface SlotMetrics {
  views: number
  likes: number
  comments: number
  shares: number
}

interface SmartTimingStore {
  version: 1
  slots: Record<string, SlotStat>
  ingested: Record<string, true>
  choices: { videoId: string; slot: string; mode: SlotMode; at: string }[]
  updatedAt: string
}

export interface SmartSlotRecommendation {
  start: string
  window: string
  label: string
  mode: SlotMode
  modeLabel: string
  reason: string
  scheduledAt: string
}

function emptyStore(): SmartTimingStore {
  return { version: 1, slots: {}, ingested: {}, choices: [], updatedAt: new Date().toISOString() }
}

export function loadSmartTiming(): SmartTimingStore {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(SMART_TIMING_KEY) : null
    if (!raw) return emptyStore()
    const p = JSON.parse(raw) as SmartTimingStore
    return p && p.version === 1 ? { ...emptyStore(), ...p } : emptyStore()
  } catch {
    return emptyStore()
  }
}

function saveSmartTiming(store: SmartTimingStore): void {
  try {
    store.updatedAt = new Date().toISOString()
    localStorage.setItem(SMART_TIMING_KEY, JSON.stringify(store))
  } catch {
    // storage non disponibile: nessun apprendimento persistito
  }
}

/** Performance ponderata di un campione: reach + engagement (like/salvataggi, commenti, condivisioni). */
function samplePerf(m: SlotMetrics): number {
  return m.views + 5 * m.likes + 8 * m.comments + 10 * m.shares
}

function slotMean(stat: SlotStat | undefined): number {
  return stat && stat.samples > 0 ? stat.perf / stat.samples : 0
}

/** Mappa un orario (ISO o "HH:MM") allo slot candidato più vicino (max 90 minuti). */
function nearestSlot(when: string): string | null {
  let mins: number
  if (/^\d{2}:\d{2}$/.test(when)) {
    mins = Number(when.slice(0, 2)) * 60 + Number(when.slice(3))
  } else {
    const d = new Date(when)
    if (Number.isNaN(d.getTime())) return null
    mins = d.getHours() * 60 + d.getMinutes()
  }
  let best: { start: string; diff: number } | null = null
  for (const c of CANDIDATE_SLOTS) {
    const cm = Number(c.start.slice(0, 2)) * 60 + Number(c.start.slice(3))
    const diff = Math.abs(cm - mins)
    if (!best || diff < best.diff) best = { start: c.start, diff }
  }
  return best && best.diff <= 90 ? best.start : null
}

/** Registra la performance reale di un post pubblicato in un certo slot (persistita in localStorage). */
export function recordSlotPerformance(when: string, metrics: SlotMetrics, videoId?: string): boolean {
  const store = loadSmartTiming()
  if (videoId && store.ingested[videoId]) return false
  const slot = nearestSlot(when)
  if (!slot) return false
  const s = store.slots[slot] ?? { samples: 0, views: 0, likes: 0, comments: 0, shares: 0, perf: 0 }
  s.samples += 1
  s.views += metrics.views
  s.likes += metrics.likes
  s.comments += metrics.comments
  s.shares += metrics.shares
  s.perf += samplePerf(metrics)
  store.slots[slot] = s
  if (videoId) store.ingested[videoId] = true
  saveSmartTiming(store)
  return true
}

/**
 * Aggiorna le statistiche degli slot dai video realmente pubblicati su TikTok (idempotente per video).
 * Likes = salvataggi (proxy: la dashboard non memorizza i like per singolo video).
 */
export function updateBestTimeFromStats(videos: VideoItem[]): number {
  let n = 0
  for (const v of videos) {
    const sch = v.tiktokSchedule
    if (!sch || sch.canceledAt || v.demo) continue
    if (v.platforms.tiktok.status !== 'published' || v.analytics.views.value <= 0) continue
    const ok = recordSlotPerformance(
      sch.scheduledAt,
      {
        views: v.analytics.views.value,
        likes: v.analytics.saves.value,
        comments: v.analytics.commentCount,
        shares: v.analytics.shares.value,
      },
      v.id,
    )
    if (ok) n += 1
  }
  return n
}

/** Una pubblicazione è annullabile solo se programmata (non "ora"), non annullata e non ancora uscita. */
export function isCancelablePublication(v: VideoItem): boolean {
  const s = v.tiktokSchedule
  return (
    !!s &&
    !s.canceledAt &&
    s.timing === 'best' &&
    v.platforms.tiktok.status === 'scheduled' &&
    Date.parse(s.scheduledAt) > Date.now()
  )
}

/**
 * Raccomandazione slot TikTok: sfruttamento dello slot migliore + esplorazione A/B ogni
 * EXPLORE_EVERY programmazioni sugli slot ancora sotto-campionati (< MIN_SLOT_SAMPLES).
 */
export function recommendSmartSlot(from: Date = new Date()): SmartSlotRecommendation {
  const store = loadSmartTiming()
  const stat = (start: string) => store.slots[start]
  const total = CANDIDATE_SLOTS.reduce((a, c) => a + (stat(c.start)?.samples ?? 0), 0)
  const chosenCount = (start: string) => store.choices.filter((c) => c.slot === start).length
  const under = CANDIDATE_SLOTS.filter((c) => (stat(c.start)?.samples ?? 0) < MIN_SLOT_SAMPLES)
  const exploreDue = store.choices.length % EXPLORE_EVERY === EXPLORE_EVERY - 1

  let pick: (typeof CANDIDATE_SLOTS)[number]
  let mode: SlotMode
  let reason: string

  if (under.length > 0 && exploreDue) {
    pick = [...under].sort(
      (a, b) =>
        (stat(a.start)?.samples ?? 0) + chosenCount(a.start) - ((stat(b.start)?.samples ?? 0) + chosenCount(b.start)) ||
        b.prior - a.prior,
    )[0]
    mode = 'ab-exploration'
    reason =
      'Test A/B: slot ' + pick.start + ' ancora poco campionato (' + (stat(pick.start)?.samples ?? 0) + '/' + MIN_SLOT_SAMPLES +
      ' campioni) per affinare l’orario migliore di @beautysuite01.'
  } else if (total > 0) {
    pick = [...CANDIDATE_SLOTS].filter((c) => (stat(c.start)?.samples ?? 0) > 0).sort((a, b) => slotMean(stat(b.start)) - slotMean(stat(a.start)))[0]
    mode = 'data-driven'
    const s = stat(pick.start)!
    reason =
      'Slot top per performance reale: ' + pick.start + ' · media ' + Math.round(s.views / s.samples) + ' views su ' + s.samples + ' post (@beautysuite01).'
  } else {
    pick = [...CANDIDATE_SLOTS].sort((a, b) => b.prior - a.prior)[0]
    mode = 'baseline'
    reason = 'Baseline B2B beauty Italia: ancora nessun post pubblicato con dati reali, si parte da ' + pick.start + ' (' + pick.label + ').'
  }

  return {
    start: pick.start,
    window: pick.window,
    label: pick.label,
    mode,
    modeLabel: SLOT_MODE_LABEL[mode],
    reason,
    scheduledAt: nextSlotDate(pick.window, from),
  }
}

/** Memorizza lo slot scelto (alimenta la rotazione A/B). */
export function recordSlotChoice(videoId: string, rec: SmartSlotRecommendation): void {
  const store = loadSmartTiming()
  store.choices = store.choices.filter((c) => c.videoId !== videoId)
  store.choices.push({ videoId, slot: rec.start, mode: rec.mode, at: new Date().toISOString() })
  saveSmartTiming(store)
}

/** Annullo: lo slot torna disponibile per il conteggio A/B. */
export function releaseSlotChoice(videoId: string): void {
  const store = loadSmartTiming()
  store.choices = store.choices.filter((c) => c.videoId !== videoId)
  saveSmartTiming(store)
}

/** Slot TikTok per @beautysuite01 con punteggio data-driven o baseline (usati da computeBestTimes). */
function smartTikTokSlots(): BestTimeSlot[] {
  const store = loadSmartTiming()
  const means = CANDIDATE_SLOTS.map((c) => slotMean(store.slots[c.start]))
  const maxMean = Math.max(1, ...means)
  return CANDIDATE_SLOTS.map((c, i) => {
    const st = store.slots[c.start]
    const samples = st?.samples ?? 0
    const data = samples > 0
    return {
      platform: 'tiktok' as const,
      label: c.label,
      window: c.window,
      score: data ? Math.round(60 + 38 * (means[i] / maxMean)) : Math.round(60 + c.prior * 30),
      reason: data
        ? 'Dati reali @beautysuite01: ' + samples + ' post, media ' + Math.round(st.views / samples) + ' views. [data-driven]'
        : 'Baseline B2B beauty Italia (nessun dato reale in questo slot). [baseline / A/B]',
      demo: true as const,
      mode: (data ? 'data-driven' : 'baseline') as SlotMode,
      samples,
    }
  })
}
