import type { VercelRequest, VercelResponse } from '@vercel/node'
import { json } from '../_lib/http.js'
import { loadWorkspaceState } from '../_lib/workspace-state.js'
import { publicError } from '../_lib/public-error.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return json(res, 405, { error: 'Method not allowed' })
  try {
    const state = await loadWorkspaceState()
    const brand = String(req.query.brand ?? '')
    const clips = Array.isArray(state?.avatarClips) ? state.avatarClips : []
    const usable = clips.filter((clip) => {
      const row = clip as { brandId?: string; durationSec?: number; outputUrl?: string }
      if (!row.outputUrl) return false
      if (brand && row.brandId !== brand) return false
      const duration = Number(row.durationSec ?? 0)
      return duration >= 25 && duration <= 40
    })
    json(res, 200, {
      clips: usable,
      insertEvery: 3,
      durationSec: [25, 40],
      transition: 'crossfade',
    })
  } catch (error) {
    json(res, 500, { error: publicError(error) })
  }
}
