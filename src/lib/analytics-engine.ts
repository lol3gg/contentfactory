import type { BrandAnalyticsRollup, BrandId, PlatformAnalytics, PlatformId, VideoItem } from '../types'
import { brandAvgViews, targetScore } from './target-score'

export const PLATFORMS: PlatformId[] = ['instagram', 'tiktok', 'facebook']
export const PLATFORM_LABEL: Record<PlatformId, string> = {
  instagram: 'Instagram',
  tiktok: 'TikTok',
  facebook: 'Facebook',
}

/** Ripartizione demo delle views per piattaforma (sostituita dalle API reali quando collegate). */
const SHARE: Record<BrandId, Record<PlatformId, number>> = {
  'beauty-suite': { instagram: 0.46, tiktok: 0.38, facebook: 0.16 },
  'manny-flow': { instagram: 0.38, tiktok: 0.3, facebook: 0.32 },
  devology: { instagram: 0.4, tiktok: 0.28, facebook: 0.32 },
}
const WATCH_MULT: Record<PlatformId, number> = { instagram: 1, tiktok: 0.92, facebook: 1.08 }
const ENG_MULT: Record<PlatformId, number> = { instagram: 1, tiktok: 1.18, facebook: 0.82 }

export interface PlatformStats {
  views: number
  watchSec: number
  engagementPct: number
  followerGrowth: number
}

const r1 = (n: number) => Math.round(n * 10) / 10
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0)

export function hasPerformance(v: VideoItem): boolean {
  return v.analytics.views.value > 0
}

export function engagementRate(v: VideoItem): number {
  const a = v.analytics
  if (a.views.value <= 0) return 0
  return ((a.saves.value + a.shares.value + a.commentCount + a.b2bClicks.value) / a.views.value) * 100
}

export function videoPlatformStats(v: VideoItem): Record<PlatformId, PlatformStats> {
  const base = engagementRate(v)
  const out = {} as Record<PlatformId, PlatformStats>
  for (const p of PLATFORMS) {
    const views = Math.round(v.analytics.views.value * SHARE[v.brandId][p])
    out[p] = {
      views,
      watchSec: r1(v.analytics.watchTimeSec.value * WATCH_MULT[p]),
      engagementPct: r1(base * ENG_MULT[p]),
      followerGrowth: Math.round(views * 0.0032 * ENG_MULT[p]),
    }
  }
  return out
}

export interface BrandPlatformRow {
  videos: number
  avgViews: number
  avgWatchSec: number
  engagementPct: number
  followerGrowth: number
}
export interface BestVideo {
  video: VideoItem
  views: number
  engagementPct: number
  targetScore: number
  reachLabel: string
}
export interface BrandAnalytics {
  perPlatform: Record<PlatformId, BrandPlatformRow>
  total: BrandPlatformRow
  best: BestVideo[]
}

export function brandAnalytics(brandId: BrandId, videos: VideoItem[]): BrandAnalytics {
  const perf = videos.filter((v) => v.brandId === brandId && hasPerformance(v))
  const perPlatform = {} as Record<PlatformId, BrandPlatformRow>
  for (const p of PLATFORMS) {
    const rows = perf.map((v) => videoPlatformStats(v)[p])
    perPlatform[p] = {
      videos: perf.length,
      avgViews: Math.round(avg(rows.map((r) => r.views))),
      avgWatchSec: r1(avg(rows.map((r) => r.watchSec))),
      engagementPct: r1(avg(rows.map((r) => r.engagementPct))),
      followerGrowth: rows.reduce((a, r) => a + r.followerGrowth, 0),
    }
  }
  const total: BrandPlatformRow = {
    videos: perf.length,
    avgViews: Math.round(avg(perf.map((v) => v.analytics.views.value))),
    avgWatchSec: r1(avg(perf.map((v) => v.analytics.watchTimeSec.value))),
    engagementPct: r1(avg(perf.map(engagementRate))),
    followerGrowth: PLATFORMS.reduce((a, p) => a + perPlatform[p].followerGrowth, 0),
  }
  const avgV = brandAvgViews(brandId, videos)
  const best = [...perf]
    .sort((a, b) => b.analytics.views.value * (1 + engagementRate(b) / 100) - a.analytics.views.value * (1 + engagementRate(a) / 100))
    .slice(0, 3)
    .map((video) => {
      const ts = targetScore(video, avgV)
      return {
        video,
        views: video.analytics.views.value,
        engagementPct: r1(engagementRate(video)),
        targetScore: ts.score,
        reachLabel: ts.label,
      }
    })
  return { perPlatform, total, best }
}

// ───────── Compat: rollup per piattaforma (BrandHealthPanel) ─────────

export function rollupBrandAnalytics(brandId: BrandId, videos: VideoItem[]): BrandAnalyticsRollup {
  const perf = videos.filter((v) => v.brandId === brandId && hasPerformance(v))
  const byPlatform = {} as Record<PlatformId, PlatformAnalytics>
  for (const p of PLATFORMS) {
    const rows = perf.map((v) => ({ v, s: videoPlatformStats(v)[p] }))
    byPlatform[p] = {
      platform: p,
      avgViews: Math.round(avg(rows.map((x) => x.s.views))),
      avgWatchTimeSec: r1(avg(rows.map((x) => x.s.watchSec))),
      engagementRate: r1(avg(rows.map((x) => x.s.engagementPct))),
      followerGrowth: rows.reduce((a, x) => a + x.s.followerGrowth, 0),
      likes: Math.round(rows.reduce((a, x) => a + x.s.views * 0.05 * ENG_MULT[p], 0)),
      comments: Math.round(rows.reduce((a, x) => a + x.v.analytics.commentCount * SHARE[brandId][p], 0)),
      shares: Math.round(rows.reduce((a, x) => a + x.v.analytics.shares.value * SHARE[brandId][p], 0)),
      topVideos: [...rows].sort((a, b) => b.s.views - a.s.views).slice(0, 3).map((x) => ({ id: x.v.id, title: x.v.title, views: x.s.views })),
      demo: true,
    }
  }
  return { brandId, byPlatform, demo: true }
}
