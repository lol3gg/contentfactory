/**
 * HeyGen API v3.
 * Docs: https://developers.heygen.com/docs/reference/list-avatar-groups
 * Groups: GET /v3/avatars
 * Looks:  GET /v3/avatars/looks
 * Photo:  POST /v3/avatars { type: "photo" }
 * Look:   GET /v3/avatars/looks/{look_id}
 * Video:  POST /v3/videos { type: "avatar", audio_url }  — lip-sync, keeps source timing
 * Status: GET /v3/videos/{video_id}
 */

const API = 'https://api.heygen.com'

export interface HeygenGroup {
  id: string
  name: string
  previewImageUrl: string
  looksCount: number
  status: string
}

export interface HeygenLook {
  id: string
  name: string
  groupId: string
  previewImageUrl: string
  status: string
  avatarType: string
}

function key(): string {
  return (process.env.HEYGEN_API_KEY ?? '').trim()
}

export function heygenConfigured(): boolean {
  return Boolean(key())
}

async function heygen(path: string, init?: RequestInit): Promise<unknown> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      'x-api-key': key(),
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  })
  const data = (await res.json().catch(() => ({}))) as {
    error?: { message?: string; code?: string }
    message?: string
  }
  if (!res.ok) {
    throw new Error(data.error?.message || data.message || `HeyGen HTTP ${res.status}`)
  }
  return data
}

export async function listAvatarGroups(): Promise<HeygenGroup[]> {
  const data = (await heygen('/v3/avatars?ownership=private&limit=50')) as {
    data?: { id?: string; name?: string; preview_image_url?: string; looks_count?: number; status?: string }[]
  }
  return (data.data ?? []).map((group) => ({
    id: String(group.id ?? ''),
    name: String(group.name ?? 'Avatar'),
    previewImageUrl: String(group.preview_image_url ?? ''),
    looksCount: Number(group.looks_count ?? 0),
    status: String(group.status ?? ''),
  }))
}

export async function listAvatarLooks(groupId?: string): Promise<HeygenLook[]> {
  const query = new URLSearchParams({ ownership: 'private', limit: '50' })
  if (groupId) query.set('group_id', groupId)
  const data = (await heygen(`/v3/avatars/looks?${query.toString()}`)) as {
    data?: {
      id?: string
      name?: string
      group_id?: string
      preview_image_url?: string
      status?: string
      avatar_type?: string
    }[]
  }
  return (data.data ?? []).map((look) => ({
    id: String(look.id ?? ''),
    name: String(look.name ?? 'Look'),
    groupId: String(look.group_id ?? ''),
    previewImageUrl: String(look.preview_image_url ?? ''),
    status: String(look.status ?? ''),
    avatarType: String(look.avatar_type ?? ''),
  }))
}

export async function createPhotoLook(input: {
  name: string
  imageUrl: string
  groupId?: string
}): Promise<{ lookId: string; groupId: string }> {
  const body: Record<string, unknown> = {
    type: 'photo',
    name: input.name,
    file: { type: 'url', url: input.imageUrl },
  }
  if (input.groupId) body.avatar_group_id = input.groupId
  const data = (await heygen('/v3/avatars', { method: 'POST', body: JSON.stringify(body) })) as {
    avatar_item?: { id?: string; group_id?: string }
    data?: { avatar_item?: { id?: string; group_id?: string }; id?: string; group_id?: string }
  }
  const item = data.avatar_item ?? data.data?.avatar_item ?? data.data
  const lookId = String(item?.id ?? '')
  if (!lookId) throw new Error('HeyGen non ha restituito l’id del look')
  return { lookId, groupId: String(item?.group_id ?? input.groupId ?? '') }
}

export async function pollLook(lookId: string): Promise<{ status: string; error?: string }> {
  const data = (await heygen(`/v3/avatars/looks/${encodeURIComponent(lookId)}`)) as {
    data?: { status?: string; error?: { message?: string } }
    status?: string
    error?: { message?: string }
  }
  const status = String(data.data?.status ?? data.status ?? 'processing')
  const error = data.data?.error?.message || data.error?.message
  return { status, error }
}

/**
 * Lip-sync the look to the original audio. audio_url is mutually exclusive with
 * script/voice_id, so words and timing stay those of the source.
 */
export async function startAvatarVideo(input: {
  lookId: string
  audioUrl: string
  title: string
}): Promise<string> {
  const data = (await heygen('/v3/videos', {
    method: 'POST',
    body: JSON.stringify({
      type: 'avatar',
      avatar_id: input.lookId,
      audio_url: input.audioUrl,
      title: input.title.slice(0, 120),
      resolution: '1080p',
      aspect_ratio: '9:16',
      engine: { type: 'heygen-avatar-6', motion_expressiveness: 'high' },
    }),
  })) as { video_id?: string; data?: { video_id?: string } }
  const videoId = String(data.video_id ?? data.data?.video_id ?? '')
  if (!videoId) throw new Error('HeyGen non ha restituito video_id')
  return videoId
}

export async function pollVideo(videoId: string): Promise<{
  status: string
  videoUrl?: string
  duration?: number
  error?: string
}> {
  const data = (await heygen(`/v3/videos/${encodeURIComponent(videoId)}`)) as {
    data?: { status?: string; video_url?: string; duration?: number; failure_message?: string }
    status?: string
    video_url?: string
    duration?: number
    failure_message?: string
  }
  const body = data.data ?? data
  return {
    status: String(body.status ?? 'processing'),
    videoUrl: body.video_url ? String(body.video_url) : undefined,
    duration: typeof body.duration === 'number' ? body.duration : undefined,
    error: body.failure_message ? String(body.failure_message) : undefined,
  }
}
