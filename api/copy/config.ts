import type { VercelRequest, VercelResponse } from '@vercel/node'
import { json } from '../_lib/http.js'
import { avatarMissing, getAvatarProvider } from '../_lib/avatar-provider.js'
import { elevenConfigured } from '../_lib/elevenlabs.js'

export default function handler(_req: VercelRequest, res: VercelResponse) {
  const provider = getAvatarProvider()
  const missing = avatarMissing()
  json(res, 200, {
    configured: Boolean(provider?.configured()) && missing.length === 0,
    provider: provider?.id ?? 'heygen',
    voiceMode: 'elevenlabs-sts',
    voiceConfigured: elevenConfigured(),
    missing,
  })
}
