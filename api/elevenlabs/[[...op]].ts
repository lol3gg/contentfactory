import type { VercelRequest, VercelResponse } from '@vercel/node'
import { elevenlabsConfigured, listVoices, textToSpeech } from '../_lib/elevenlabs-server.js'
import { json, requireAgentKey } from '../_lib/http.js'
import { elevenlabsDefaultVoiceId } from '../_lib/server-env.js'

function opName(req: VercelRequest): string {
  const q = req.query.op
  if (Array.isArray(q) && q[0]) return String(q[0])
  if (typeof q === 'string' && q) return q
  return 'status'
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const op = opName(req)

  if (op === 'status' && req.method === 'GET') {
    return json(res, 200, {
      configured: elevenlabsConfigured(),
      defaultVoiceId: elevenlabsDefaultVoiceId() || null,
    })
  }

  if (!requireAgentKey(req, res)) return

  if (op === 'voices' && req.method === 'GET') {
    try {
      return json(res, 200, await listVoices())
    } catch (e) {
      return json(res, 502, { error: e instanceof Error ? e.message : 'ElevenLabs error' })
    }
  }

  if (op === 'tts' && req.method === 'POST') {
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
      return res.end(audio)
    } catch (e) {
      return json(res, 502, { error: e instanceof Error ? e.message : 'ElevenLabs TTS failed' })
    }
  }

  return json(res, 404, { error: 'Unknown ElevenLabs op' })
}