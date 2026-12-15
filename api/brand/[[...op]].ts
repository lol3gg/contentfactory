import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { json, requireAgentKey } from '../_lib/http.js'
import { routeSegments } from '../_lib/route-op.js'
import { patchWorkspaceState } from '../_lib/workspace-patch.js'
import { loadWorkspaceState } from '../_lib/workspace-state.js'
import { publicError } from '../_lib/public-error.js'
import { isBrandId } from '../_lib/types.js'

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
  const seg = routeSegments(req, '/api/brand')
  const [a, b] = seg

  if (a === 'beauty-suite' && b === 'analytics' && req.method === 'GET') {
    if (!requireAgentKey(req, res)) return
    try {
      const state = await loadWorkspaceState()
      const videos = Array.isArray(state?.videos) ? (state.videos as Record<string, unknown>[]) : []
      const published = videos.filter((video) => video.brandId === 'beauty-suite' && isPublished(video))
      return json(res, 200, {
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
      return json(res, 500, { error: e instanceof Error ? e.message : 'Errore server' })
    }
  }

  if (a === 'beauty-suite' && b === 'direttive' && req.method === 'GET') {
    if (!requireAgentKey(req, res)) return
    try {
      const directives = readFileSync(join(process.cwd(), 'docs', 'direttive-creative-beauty-suite.md'), 'utf8')
      return json(res, 200, { brand: 'beauty-suite', format: 'markdown', directives })
    } catch (e) {
      return json(res, 500, { error: e instanceof Error ? e.message : 'Direttive non disponibili' })
    }
  }

  if (a === 'ideas' && req.method === 'POST') {
    if (!requireAgentKey(req, res)) return
    const body = (req.body ?? {}) as { brandId?: string; title?: string; note?: string; scheduledFor?: string }
    if (!isBrandId(String(body.brandId ?? ''))) return json(res, 400, { error: 'brand non valido' })
    const title = String(body.title ?? '').trim()
    if (!title) return json(res, 400, { error: 'title mancante' })
    const scheduledFor = /^\d{4}-\d{2}-\d{2}$/.test(String(body.scheduledFor ?? ''))
      ? String(body.scheduledFor)
      : new Date().toISOString().slice(0, 10)
    try {
      const idea = {
        id: randomUUID(),
        brandId: body.brandId,
        title,
        note: String(body.note ?? ''),
        scheduledFor,
        status: 'queued',
      }
      await patchWorkspaceState((state) => {
        const list = Array.isArray(state.plannedIdeas) ? [...(state.plannedIdeas as object[])] : []
        list.unshift(idea)
        state.plannedIdeas = list.slice(0, 80)
      })
      return json(res, 200, { ok: true, idea })
    } catch (error) {
      return json(res, 500, { error: publicError(error) })
    }
  }

  if (a === 'settings' && (req.method === 'POST' || req.method === 'PATCH')) {
    if (!requireAgentKey(req, res)) return
    const body = (req.body ?? {}) as {
      brandId?: string
      accentOverride?: string
      fontFamily?: string
      logoUrl?: string
      allowedFormats?: string[]
    }
    if (!isBrandId(String(body.brandId ?? ''))) return json(res, 400, { error: 'brand non valido' })
    try {
      await patchWorkspaceState((state) => {
        const settings = (state.brandSettings ?? {}) as Record<string, Record<string, unknown>>
        const current = { ...(settings[body.brandId!] ?? {}) }
        if (typeof body.accentOverride === 'string') current.accentOverride = body.accentOverride
        if (typeof body.fontFamily === 'string') current.fontFamily = body.fontFamily
        if (typeof body.logoUrl === 'string') current.logoUrl = body.logoUrl
        if (Array.isArray(body.allowedFormats)) current.allowedFormats = body.allowedFormats
        settings[body.brandId!] = current
        state.brandSettings = settings
      })
      return json(res, 200, { ok: true })
    } catch (error) {
      return json(res, 500, { error: publicError(error) })
    }
  }

  return json(res, 404, { error: 'Unknown brand op' })
}