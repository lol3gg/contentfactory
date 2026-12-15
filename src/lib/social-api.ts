import type { BrandId, PlatformId, SocialConnection, VideoItem } from '../types'

/**
 * Social API layer — swap demo bodies with real Graph / TikTok / Pages calls later.
 * Contract stays stable for UI + store.
 */
export interface PublishResult {
  ok: boolean
  platform: PlatformId
  mode: 'demo' | 'live'
  message: string
  scheduledAt: string | null
}

export interface StatsSyncResult {
  ok: boolean
  mode: 'demo' | 'live'
  message: string
  syncedAt: string
}

export async function connectPlatformDemo(
  _brandId: BrandId,
  platform: PlatformId,
): Promise<SocialConnection> {
  await wait(400)
  return {
    platform,
    status: 'demo',
    accountLabel: `${platform} · connesso in modalità demo`,
    lastSync: new Date().toISOString(),
    apiKeyHint: '',
  }
}

export async function disconnectPlatform(platform: PlatformId): Promise<SocialConnection> {
  await wait(200)
  return {
    platform,
    status: 'disconnected',
    accountLabel: 'Non connesso',
    lastSync: null,
    apiKeyHint: '',
  }
}

export async function publishApprovedVideo(
  _video: VideoItem,
  platforms: PlatformId[],
  bestWindows: Partial<Record<PlatformId, string>>,
  connections: Record<PlatformId, SocialConnection>,
): Promise<PublishResult[]> {
  await wait(600)
  return platforms.map((platform) => {
    const conn = connections[platform]
    if (!conn || conn.status === 'disconnected') {
      return {
        ok: false,
        platform,
        mode: 'demo',
        message: `${platform}: non connesso — attiva la connessione API. [demo]`,
        scheduledAt: null,
      }
    }
    const window = bestWindows[platform] ?? 'prossima fascia ottimale'
    return {
      ok: true,
      platform,
      mode: conn.status === 'connected' ? 'live' : 'demo',
      message: `Programmato su ${platform} · ${window}. Caption pronta. [demo]`,
      scheduledAt: new Date().toISOString(),
    }
  })
}

export async function syncStatsDemo(brandId: BrandId): Promise<StatsSyncResult> {
  await wait(500)
  return {
    ok: true,
    mode: 'demo',
    message: `Statistiche ${brandId} aggiornate da feed dimostrativo (views, commenti, reach, saves). [demo]`,
    syncedAt: new Date().toISOString(),
  }
}

function wait(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}
