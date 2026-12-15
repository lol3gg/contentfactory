import type { BrandId, VideoItem } from '../types'
import { readPerformance } from './brand-feed'

export function videoViews(video: VideoItem): number {
  return readPerformance(video).views
}

export function videoLikes(video: VideoItem): number {
  return readPerformance(video).likes ?? 0
}

export function videoCompletion(video: VideoItem): number {
  return readPerformance(video).completionRate
}

export function videoTrend(video: VideoItem): number {
  return video.analytics?.views?.deltaPct ?? 0
}

export interface BrandRollup {
  views: number
  likes: number
  completion: number
  trend: number
  published: number
}

export function rollupBrand(videos: VideoItem[], brandId: BrandId): BrandRollup {
  const published = videos.filter((v) => v.brandId === brandId && v.status === 'published')
  if (!published.length) return { views: 0, likes: 0, completion: 0, trend: 0, published: 0 }
  const views = published.reduce((sum, v) => sum + videoViews(v), 0)
  const likes = published.reduce((sum, v) => sum + videoLikes(v), 0)
  const completion = published.reduce((sum, v) => sum + videoCompletion(v), 0) / published.length
  const trend = published.reduce((sum, v) => sum + videoTrend(v), 0) / published.length
  return { views, likes, completion, trend, published: published.length }
}

/** Serie stabile a 8 punti dal totale e dal delta, senza dati casuali. */
export function trendSeries(views: number, deltaPct: number): number[] {
  const end = Math.max(0, views)
  const factor = 1 + deltaPct / 100
  const start = factor === 0 ? end : Math.max(0, end / factor)
  return Array.from({ length: 8 }, (_, i) => start + ((end - start) * i) / 7)
}
