import type { PublishedPerformance, VideoItem } from '../types'
import type { QueuedVideo } from './video-queue'

export type PublicStatus = 'in-coda' | 'approvato' | 'pubblicato' | 'annullato'

export const STATUS_LABEL: Record<PublicStatus, string> = {
  'in-coda': 'in coda',
  approvato: 'approvato',
  pubblicato: 'pubblicato',
  annullato: 'annullato',
}

export interface FeedItem {
  id: string
  title: string
  createdAt: string
  status: PublicStatus
  videoUrl?: string
  thumbnailUrl?: string
  performance: PublishedPerformance | null
}

export function readPerformance(video: VideoItem): PublishedPerformance {
  return {
    views: video.performance?.views ?? video.analytics?.views?.value ?? 0,
    completionRate: video.performance?.completionRate ?? video.analytics?.completionRate?.value ?? 0,
    shares: video.performance?.shares ?? video.analytics?.shares?.value ?? 0,
    followersGained: video.performance?.followersGained ?? 0,
    likes: video.performance?.likes ?? 0,
  }
}

export function withPublishedPerformance(video: VideoItem): VideoItem {
  if (video.status !== 'published' || video.performance) return video
  return { ...video, performance: readPerformance(video) }
}

export function videoPublicStatus(video: VideoItem): PublicStatus {
  if (video.tiktokSchedule?.canceledAt || video.status === 'revision') return 'annullato'
  if (video.status === 'published') return 'pubblicato'
  if (video.status === 'ready') return 'approvato'
  const platforms = video.platforms ? Object.values(video.platforms) : []
  if (platforms.some((p) => p.status === 'published')) return 'pubblicato'
  if (platforms.some((p) => p.status === 'scheduled')) return 'approvato'
  return 'in-coda'
}

function queuePublicStatus(status: QueuedVideo['status']): PublicStatus {
  if (status === 'Pubblicato') return 'pubblicato'
  if (status === 'Programmato') return 'approvato'
  if (status === 'Scartato') return 'annullato'
  return 'in-coda'
}

export function brandFeed(brandId: string, videos: VideoItem[], queue: QueuedVideo[]): FeedItem[] {
  const own = videos.filter((v) => v.brandId === brandId)
  const ids = new Set(own.map((v) => v.id))
  const fromVideos: FeedItem[] = own.map((v) => {
    const status = videoPublicStatus(v)
    return {
      id: v.id,
      title: v.title,
      createdAt: v.createdAt,
      status,
      videoUrl: v.videoUrl,
      thumbnailUrl: v.tiktokSchedule?.coverDataUrl,
      performance: status === 'pubblicato' ? readPerformance(v) : null,
    }
  })
  const fromQueue: FeedItem[] = queue
    .filter((q) => q.brandId === brandId && (!q.sourceVideoId || !ids.has(q.sourceVideoId)))
    .map((q) => ({
      id: q.id,
      title: q.title,
      createdAt: q.createdAt,
      status: queuePublicStatus(q.status),
      videoUrl: q.videoUrl,
      thumbnailUrl: q.thumbnailUrl,
      performance: null,
    }))
  return [...fromVideos, ...fromQueue].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function countFeed(items: FeedItem[]): Record<PublicStatus, number> {
  return {
    'in-coda': items.filter((i) => i.status === 'in-coda').length,
    approvato: items.filter((i) => i.status === 'approvato').length,
    pubblicato: items.filter((i) => i.status === 'pubblicato').length,
    annullato: items.filter((i) => i.status === 'annullato').length,
  }
}
