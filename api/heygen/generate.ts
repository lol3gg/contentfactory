import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createAvatarVideo } from '../_lib/heygen-server.js'
import { json, requireAgentKey } from '../_lib/http.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' })
  if (!requireAgentKey(req, res)) return
  const body = (typeof req.body === 'object' && req.body ? req.body : {}) as Record<string, unknown>
  try {
    const data = await createAvatarVideo(body)
    json(res, 200, data)
  } catch (e) {
    json(res, 502, { error: e instanceof Error ? e.message : 'HeyGen error' })
  }
}