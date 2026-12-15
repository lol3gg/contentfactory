import type { VercelRequest, VercelResponse } from '@vercel/node'
import {
  createAvatarVideo,
  getVideoStatus,
  heygenConfigured,
  heygenPing,
  listAvatars,
} from '../_lib/heygen-server.js'
import { json, requireAgentKey } from '../_lib/http.js'

function opName(req: VercelRequest): string {
  const q = req.query.op
  if (Array.isArray(q) && q[0]) return String(q[0])
  if (typeof q === 'string' && q) return q
  return 'status'
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const op = opName(req)

  if (op === 'status' && req.method === 'GET') {
    const configured = heygenConfigured()
    let live = false
    if (configured) {
      try {
        live = await heygenPing()
      } catch {
        live = false
      }
    }
    return json(res, 200, { configured, live })
  }

  if (!requireAgentKey(req, res)) return

  if (op === 'avatars' && req.method === 'GET') {
    try {
      return json(res, 200, await listAvatars())
    } catch (e) {
      return json(res, 502, { error: e instanceof Error ? e.message : 'HeyGen error' })
    }
  }

  if (op === 'video' && req.method === 'GET') {
    const videoId = String(req.query.videoId ?? '')
    if (!videoId) return json(res, 400, { error: 'videoId required' })
    try {
      return json(res, 200, await getVideoStatus(videoId))
    } catch (e) {
      return json(res, 502, { error: e instanceof Error ? e.message : 'HeyGen error' })
    }
  }

  if (op === 'generate' && req.method === 'POST') {
    const body = (typeof req.body === 'object' && req.body ? req.body : {}) as Record<string, unknown>
    try {
      return json(res, 200, await createAvatarVideo(body))
    } catch (e) {
      return json(res, 502, { error: e instanceof Error ? e.message : 'HeyGen error' })
    }
  }

  return json(res, 404, { error: 'Unknown HeyGen op' })
}