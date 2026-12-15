import type { VercelRequest, VercelResponse } from '@vercel/node'
import { getVideoStatus } from '../_lib/heygen-server.js'
import { json, requireAgentKey } from '../_lib/http.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return json(res, 405, { error: 'Method not allowed' })
  if (!requireAgentKey(req, res)) return
  const videoId = String(req.query.videoId ?? '')
  if (!videoId) return json(res, 400, { error: 'videoId required' })
  try {
    const data = await getVideoStatus(videoId)
    json(res, 200, data)
  } catch (e) {
    json(res, 502, { error: e instanceof Error ? e.message : 'HeyGen error' })
  }
}