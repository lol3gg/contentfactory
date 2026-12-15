import type { VercelRequest, VercelResponse } from '@vercel/node'
import { json, requireAgentKey } from '../../_lib/http.js'
import { loadWorkspaceState } from '../../_lib/workspace-state.js'

function num(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

function isPublished(video: Record<string, unknown>): boolean {
  if (video.status === 'published') return true
  const platforms = video.platforms as Record<string, { status?: string }> | undefined
  if (!platforms) return false
  return Object.values(platforms).some((p) => p?.status === 'published')
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return json(res, 405, { error: 'Method not allowed' })
  if (!requireAgentKey(req, res)) return
  try {
    const state = await loadWorkspaceState()
    const videos = Array.isArray(state?.videos) ? (state.videos as Record<string, unknown>[]) : []
    const published = videos.filter((video) => video.brandId === 'beauty-suite' && isPublished(video))
    json(res, 200, {
      brand: 'beauty-suite',
      videos: published.map((video) => {
        const performance = (video.performance ?? {}) as Record<string, unknown>
        const analytics = (video.analytics ?? {}) as Record<string, { value?: number }>
        return {
          id: video.id ?? '',
          title: video.title ?? '',
          createdAt: video.createdAt ?? '',
          views: num(performance.views ?? analytics.views?.value),
          completionRate: num(performance.completionRate ?? analytics.completionRate?.value),
          shares: num(performance.shares ?? analytics.shares?.value),
          followersGained: num(performance.followersGained),
        }
      }),
    })
  } catch (e) {
    json(res, 500, { error: e instanceof Error ? e.message : 'Errore server' })
  }
}
