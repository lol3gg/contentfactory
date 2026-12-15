import type { VercelRequest, VercelResponse } from '@vercel/node'
import { json } from '../_lib/http.js'
import { avatarMissing, getAvatarProvider } from '../_lib/avatar-provider.js'

export default function handler(_req: VercelRequest, res: VercelResponse) {
  const provider = getAvatarProvider()
  const missing = avatarMissing()
  json(res, 200, {
    configured: Boolean(provider?.configured()) && !missing.includes('FIREBASE_SERVICE_ACCOUNT_JSON') && !missing.includes('HEYGEN_API_KEY'),
    provider: provider?.id ?? 'heygen',
    voiceMode: 'source-audio',
    voiceConfigured: false,
    missing,
  })
}
