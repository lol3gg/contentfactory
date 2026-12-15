import {
  createPhotoLook,
  heygenConfigured,
  listAvatarGroups,
  listAvatarLooks,
  pollLook,
  pollVideo,
  startAvatarVideo,
  type HeygenGroup,
  type HeygenLook,
} from './heygen.js'

export interface AvatarProvider {
  id: string
  configured(): boolean
  listGroups(): Promise<HeygenGroup[]>
  listLooks(groupId?: string): Promise<HeygenLook[]>
  createPhotoLook(input: { name: string; imageUrl: string; groupId?: string }): Promise<{ lookId: string; groupId: string }>
  pollLook(lookId: string): Promise<{ status: string; error?: string }>
  startVideo(input: { lookId: string; audioUrl: string; title: string }): Promise<string>
  pollVideo(videoId: string): Promise<{ status: string; videoUrl?: string; duration?: number; error?: string }>
}

const heygen: AvatarProvider = {
  id: 'heygen',
  configured: heygenConfigured,
  listGroups: listAvatarGroups,
  listLooks: listAvatarLooks,
  createPhotoLook,
  pollLook,
  startVideo: (input) => startAvatarVideo(input),
  pollVideo,
}

/** Primary provider is HeyGen. Another id can be added here without touching the routes. */
export function getAvatarProvider(): AvatarProvider | null {
  const id = (process.env.AVATAR_PROVIDER ?? 'heygen').trim() || 'heygen'
  if (id === 'heygen') return heygen
  return null
}

export function avatarMissing(): string[] {
  const missing: string[] = []
  const id = (process.env.AVATAR_PROVIDER ?? 'heygen').trim() || 'heygen'
  if (id !== 'heygen') missing.push('AVATAR_PROVIDER=heygen')
  if (!process.env.HEYGEN_API_KEY?.trim()) missing.push('HEYGEN_API_KEY')
  if (!process.env.ELEVENLABS_API_KEY?.trim()) missing.push('ELEVENLABS_API_KEY')
  if (!process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim()) missing.push('FIREBASE_SERVICE_ACCOUNT_JSON')
  return missing
}
