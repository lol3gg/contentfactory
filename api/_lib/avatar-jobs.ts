import { randomUUID } from 'node:crypto'
import { getAvatarProvider } from './avatar-provider.js'
import { publicError } from './public-error.js'
import { workspaceId } from './server-env.js'
import { elevenConfigured, speechToSpeech } from './elevenlabs.js'
import { uploadPublicObject } from './storage-upload.js'
import { patchWorkspaceState } from './workspace-patch.js'
import { supabaseAdmin } from './supabase-server.js'
import { workspaceServerReady } from './workspace-store.js'
import type { BrandId } from './types.js'

export interface AvatarJob {
  id: string
  brandId: BrandId
  title: string
  status: 'not_configured' | 'queued' | 'processing' | 'done' | 'failed'
  phase: 'idle' | 'creating_look' | 'rendering' | 'save'
  videoUrl: string
  audioUrl: string
  photoUrls: string[]
  groupId: string
  lookId: string
  photoCursor: number
  provider: string
  providerVideoId: string
  outputUrl: string
  durationSec: number
  error: string
  voiceMode: 'source-audio' | 'elevenlabs-sts'
  createdAt: string
  updatedAt: string
}

function clean(job: AvatarJob): AvatarJob {
  return {
    ...job,
    error: job.error ? publicError(new Error(job.error)) : '',
  }
}

export async function saveJob(job: AvatarJob): Promise<void> {
  if (!workspaceServerReady()) throw new Error('Supabase non configurato')
  const { error } = await supabaseAdmin().from('cf_avatar_job').upsert(
    {
      id: job.id,
      workspace_id: workspaceId(),
      payload: clean(job),
      updated_at: job.updatedAt,
    },
    { onConflict: 'id' },
  )
  if (error) throw error
}

export async function readJob(id: string): Promise<AvatarJob | null> {
  if (!workspaceServerReady()) return null
  const { data, error } = await supabaseAdmin()
    .from('cf_avatar_job')
    .select('payload')
    .eq('workspace_id', workspaceId())
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  if (!data?.payload) return null
  return data.payload as AvatarJob
}

export function newJob(input: {
  brandId: BrandId
  title: string
  videoUrl: string
  photoUrls: string[]
  groupId: string
  lookId: string
  durationSec: number
}): AvatarJob {
  const now = new Date().toISOString()
  return {
    id: randomUUID(),
    brandId: input.brandId,
    title: input.title || 'Avatar',
    status: 'queued',
    phase: input.lookId ? 'rendering' : 'creating_look',
    videoUrl: input.videoUrl,
    audioUrl: input.videoUrl,
    photoUrls: input.photoUrls,
    groupId: input.groupId,
    lookId: input.lookId,
    photoCursor: input.lookId ? input.photoUrls.length : 0,
    provider: 'heygen',
    providerVideoId: '',
    outputUrl: '',
    durationSec: input.durationSec,
    error: '',
    voiceMode: 'source-audio',
    createdAt: now,
    updatedAt: now,
  }
}

function touch(job: AvatarJob, patch: Partial<AvatarJob>): AvatarJob {
  return { ...job, ...patch, updatedAt: new Date().toISOString() }
}

/** One poll step. Safe to call from the browser on an interval. */
export async function advanceJob(job: AvatarJob): Promise<AvatarJob> {
  if (job.status === 'done' || job.status === 'failed' || job.status === 'not_configured') return job
  const provider = getAvatarProvider()
  if (!provider?.configured()) {
    const next = touch(job, { status: 'not_configured', error: 'HeyGen non configurato' })
    await saveJob(next)
    return next
  }
  try {
    let current = job
    if (current.phase === 'creating_look' && current.photoCursor < current.photoUrls.length) {
      const photo = current.photoUrls[current.photoCursor]
      if (!photo) throw new Error('Foto di riferimento mancante')
      const created = await provider.createPhotoLook({
        name: `${current.title} ${current.photoCursor + 1}`,
        imageUrl: photo,
        groupId: current.groupId || undefined,
      })
      current = touch(current, {
        lookId: current.lookId || created.lookId,
        groupId: created.groupId || current.groupId,
        photoCursor: current.photoCursor + 1,
        status: 'processing',
      })
      await saveJob(current)
      if (current.photoCursor < current.photoUrls.length) return current
    }
    if (current.phase === 'creating_look' && current.lookId) {
      const look = await provider.pollLook(current.lookId)
      if (look.status === 'failed') throw new Error(look.error || 'Creazione look fallita')
      if (look.status !== 'completed') {
        current = touch(current, { status: 'processing' })
        await saveJob(current)
        return current
      }
      current = touch(current, { phase: 'rendering' })
    }
    if (current.phase === 'rendering' && current.voiceMode !== 'elevenlabs-sts') {
      if (!elevenConfigured()) throw new Error('Voce italiana non configurata')
      const source = await fetch(current.videoUrl)
      if (!source.ok) throw new Error('Video sorgente non leggibile')
      const bytes = Buffer.from(await source.arrayBuffer())
      const voice = await speechToSpeech(bytes, 'source.mp4', source.headers.get('content-type') || 'video/mp4')
      const audioUrl = await uploadPublicObject(`avatars/${current.brandId}/${current.id}-voice.mp3`, voice, 'audio/mpeg')
      current = touch(current, { audioUrl, voiceMode: 'elevenlabs-sts', status: 'processing' })
      await saveJob(current)
      return current
    }
    if (current.phase === 'rendering' && !current.providerVideoId) {
      const videoId = await provider.startVideo({
        lookId: current.lookId,
        audioUrl: current.audioUrl,
        title: current.title,
      })
      current = touch(current, { providerVideoId: videoId, status: 'processing' })
      await saveJob(current)
      return current
    }
    if (current.phase === 'rendering' && current.providerVideoId) {
      const video = await provider.pollVideo(current.providerVideoId)
      if (video.status === 'failed') throw new Error(video.error || 'Render fallito')
      if (video.status !== 'completed' || !video.videoUrl) {
        current = touch(current, { status: 'processing' })
        await saveJob(current)
        return current
      }
      const file = await fetch(video.videoUrl)
      if (!file.ok) throw new Error('Download del video HeyGen non riuscito')
      const buffer = Buffer.from(await file.arrayBuffer())
      const outputUrl = await uploadPublicObject(
        `videos/${current.brandId}/avatar/${current.id}.mp4`,
        buffer,
        'video/mp4',
      )
      const duration = video.duration || current.durationSec
      current = touch(current, { status: 'done', phase: 'save', outputUrl, durationSec: duration, error: '' })
      await saveJob(current)
      await rememberClip(current)
      return current
    }
    return current
  } catch (error) {
    const failed = touch(job, { status: 'failed', error: publicError(error) })
    await saveJob(failed)
    return failed
  }
}

async function rememberClip(job: AvatarJob): Promise<void> {
  const clip = {
    id: job.id,
    brandId: job.brandId,
    title: job.title,
    durationSec: job.durationSec,
    outputUrl: job.outputUrl,
    createdAt: job.updatedAt,
    transition: 'crossfade',
  }
  await patchWorkspaceState((state) => {
    const clips = Array.isArray(state.avatarClips) ? [...(state.avatarClips as object[])] : []
    if (!clips.some((item) => (item as { id?: string }).id === clip.id)) clips.unshift(clip)
    state.avatarClips = clips.slice(0, 40)
    const feed = Array.isArray(state.agentFeed) ? [...(state.agentFeed as object[])] : []
    feed.unshift({
      id: `copy-${job.id}`,
      at: job.updatedAt,
      from: 'Copy',
      to: 'Montaggio',
      brandId: job.brandId,
      kind: 'status',
      text: `Clip avatar pronta «${job.title}» (${job.durationSec}s, crossfade). Si inserisce solo ogni 3 video, tra 25 e 40 secondi.`,
    })
    state.agentFeed = feed.slice(0, 80)
  })
}