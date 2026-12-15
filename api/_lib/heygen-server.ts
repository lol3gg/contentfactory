import { heygenApiKey } from './server-env.js'

const BASE = 'https://api.heygen.com'

function headers(): HeadersInit {
  const key = heygenApiKey()
  if (!key) throw new Error('HEYGEN_API_KEY non configurata')
  return {
    'X-Api-Key': key,
    'Content-Type': 'application/json',
  }
}

export function heygenConfigured(): boolean {
  return Boolean(heygenApiKey())
}

/** Verifica chiave (endpoint leggero). */
export async function heygenPing(): Promise<boolean> {
  const res = await fetch(`${BASE}/v1/video.list?limit=1`, { headers: headers() })
  return res.ok
}

export async function listAvatars() {
  const res = await fetch(`${BASE}/v2/avatars`, { headers: headers() })
  if (!res.ok) throw new Error(`HeyGen avatars: ${res.status}`)
  return res.json()
}

export async function getVideoStatus(videoId: string) {
  const res = await fetch(`${BASE}/v2/videos/${encodeURIComponent(videoId)}`, { headers: headers() })
  if (!res.ok) throw new Error(`HeyGen video: ${res.status}`)
  return res.json()
}

export async function createAvatarVideo(body: Record<string, unknown>) {
  const res = await fetch(`${BASE}/v2/video/generate`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify(body),
  })
  if (!res.ok) {
    const err = await res.text().catch(() => '')
    throw new Error(`HeyGen generate: ${res.status} ${err.slice(0, 200)}`)
  }
  return res.json()
}