import type { VercelRequest, VercelResponse } from '@vercel/node'
import { textToSpeech } from '../_lib/elevenlabs-server.js'
import { json, requireAgentKey } from '../_lib/http.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' })
  if (!requireAgentKey(req, res)) return
  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
  const text = String(body?.text ?? '').trim()
  if (!text) return json(res, 400, { error: 'text obbligatorio' })
  try {
    const { audio, contentType } = await textToSpeech({
      text,
      voiceId: body?.voiceId ? String(body.voiceId) : undefined,
      modelId: body?.modelId ? String(body.modelId) : undefined,
    })
    res.status(200).setHeader('Content-Type', contentType)
    res.end(audio)
  } catch (e) {
    json(res, 502, { error: e instanceof Error ? e.message : 'ElevenLabs TTS failed' })
  }
}