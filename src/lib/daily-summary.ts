import type { BrandId, DailySummary as DailySummaryRow, FactoryState, MessengerLogEntry, PlatformId, VideoItem } from '../types'
import { BRANDS } from '../data/brands'
import { bestWeekdays, computeBestTimes, improvementHints, recommendFrequency, topSlotPerPlatform, WEEKDAY_NAMES, type FrequencyAdvice } from './best-times'
import { isToday } from './format'
import { PLATFORM_LABEL, PLATFORMS } from './analytics-engine'
import { brandAvgViews } from './target-score'

function hash(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0
  return h
}

export interface BrandDailySummary {
  brandId: BrandId
  publishedToday: VideoItem | null
  lastPublished: VideoItem | null
  nextReady: VideoItem | null
  viewsToday: number
  viewsYesterday: number
  deltaPct: number
  bestTimes: Record<PlatformId, string>
  tomorrowDay: string
  tomorrowStrong: boolean
  frequency: FrequencyAdvice
  whatsappText: string
}

/** Serie giornaliera dimostrativa (sostituita dalle API statistiche quando collegate). */
export function buildBrandDailySummary(brandId: BrandId, videos: VideoItem[]): BrandDailySummary {
  const own = videos.filter((v) => v.brandId === brandId)
  const published = own.filter((v) => v.status === 'published').sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const publishedToday = published.find((v) => isToday(v.createdAt)) ?? null
  const lastPublished = published[0] ?? null
  const nextReady = own.find((v) => v.status === 'ready') ?? null
  const avg = brandAvgViews(brandId, videos)
  const viewsToday = Math.round(avg * (0.8 + (hash(brandId + 'today') % 45) / 100))
  const viewsYesterday = Math.round(avg * (0.8 + (hash(brandId + 'yday') % 35) / 100))
  const deltaPct = Math.round(((viewsToday - viewsYesterday) / Math.max(1, viewsYesterday)) * 100)
  const top = topSlotPerPlatform(computeBestTimes(brandId, videos))
  const bestTimes = {} as Record<PlatformId, string>
  for (const p of PLATFORMS) bestTimes[p] = top[p].window
  const t = new Date()
  t.setDate(t.getDate() + 1)
  const tomorrowDay = WEEKDAY_NAMES[t.getDay()]
  const tomorrowStrong = bestWeekdays(brandId, videos).some((d) => d.day === tomorrowDay)
  const frequency = recommendFrequency(brandId, videos)
  const sign = deltaPct >= 0 ? '+' : ''
  const whatsappText = [
    `Content Factory · Riepilogo giornaliero · ${BRANDS[brandId].name}`,
    '',
    `📹 Pubblicato oggi: ${publishedToday ? publishedToday.title : 'nessun video ancora' + (lastPublished ? ` (ultimo: ${lastPublished.title})` : '')}`,
    `📈 Vs ieri: ${sign}${deltaPct}% (${viewsToday.toLocaleString('it-IT')} vs ${viewsYesterday.toLocaleString('it-IT')} views)`,
    `⏰ Miglior orario per domani (${tomorrowDay}${tomorrowStrong ? ', giorno forte' : ''}): IG ${bestTimes.instagram} · TikTok ${bestTimes.tiktok} · FB ${bestTimes.facebook}`,
    `🔁 Frequenza consigliata: ${frequency.perDay} video/giorno`,
    '',
    'Dati dimostrativi · simulazione webhook finché le chiavi non sono inserite in Collegamenti.',
  ].join('\n')
  return { brandId, publishedToday, lastPublished, nextReady, viewsToday, viewsYesterday, deltaPct, bestTimes, tomorrowDay, tomorrowStrong, frequency, whatsappText }
}

export { PLATFORM_LABEL }

/** Video con domanda inviata e risposta ancora in attesa (log: dal più recente). */
export function pendingVideoIds(log: MessengerLogEntry[]): string[] {
  const seen = new Set<string>()
  const pending: string[] = []
  for (const e of log) {
    if (seen.has(e.videoId)) continue
    seen.add(e.videoId)
    if (e.direction === 'outbound') pending.push(e.videoId)
  }
  return pending
}

/** Compat con DailySummaryCard (types.DailySummary). */
export function buildDailySummary(brandId: BrandId, state: FactoryState): DailySummaryRow {
  const s = buildBrandDailySummary(brandId, state.videos)
  const shown = s.publishedToday ?? s.lastPublished
  const hints = improvementHints(brandId, state.videos)
  return {
    brandId,
    date: new Date().toLocaleDateString('it-IT'),
    videoId: shown?.id ?? null,
    videoTitle: shown ? shown.title : 'Nessun video pubblicato oggi',
    publishedToday: s.publishedToday ? 1 : 0,
    viewsToday: s.viewsToday,
    viewsYesterday: s.viewsYesterday,
    deltaPct: s.deltaPct,
    bestTomorrow: s.bestTimes,
    frequency: { recommended: s.frequency.perDay, reason: s.frequency.reason, demo: true },
    nextImprove: (hints.find((h) => h.status === 'fix') ?? hints[0]).text,
    telegramPreview: s.whatsappText,
    demo: true,
  }
}
