import type { VercelRequest, VercelResponse } from '@vercel/node'
import { elevenlabsConfigured } from '../_lib/elevenlabs-server.js'
import { json } from '../_lib/http.js'
import { elevenlabsDefaultVoiceId } from '../_lib/server-env.js'

export default async function handler(_req: VercelRequest, res: VercelResponse) {
  json(res, 200, {
    configured: elevenlabsConfigured(),
    defaultVoiceId: elevenlabsDefaultVoiceId() || null,
  })
}