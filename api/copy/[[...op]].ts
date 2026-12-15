import type { VercelRequest, VercelResponse } from '@vercel/node'
import { randomUUID } from 'node:crypto'
import { json } from '../_lib/http.js'
import { parseMultipart } from '../_lib/multipart.js'
import { routeSegments } from '../_lib/route-op.js'
import { advanceJob, newJob, readJob, saveJob } from '../_lib/avatar-jobs.js'
import { avatarMissing, getAvatarProvider } from '../_lib/avatar-provider.js'
import { elevenConfigured } from '../_lib/elevenlabs.js'
import { loadWorkspaceState } from '../_lib/workspace-state.js'
import { uploadPublicObject, uploadVideoMp4 } from '../_lib/storage-upload.js'
import { publicError } from '../_lib/public-error.js'
import { isBrandId } from '../_lib/types.js'

export const config = { api: { bodyParser: false } }

const MAX = 4_000_000

async function readJsonBody(req: VercelRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') return req.body as Record<string, unknown>
  const chunks: Buffer[] = []
  await new Promise<void>((resolve, reject) => {
    req.on('data', (c: Buffer) => chunks.push(c))
    req.on('end', () => resolve())
    req.on('error', reject)
  })
  const raw = Buffer.concat(chunks).toString('utf8')
  return raw ? (JSON.parse(raw) as Record<string, unknown>) : {}
}

function publicJob(job: {
  id: string
  status: string
  error: string
  outputUrl: string
  title: string
  phase: string
  voiceMode: string
  durationSec: number
}) {
  return {
    id: job.id,
    status: job.status,
    phase: job.phase,
    error: job.error,
    outputUrl: job.outputUrl,
    title: job.title,
    voiceMode: job.voiceMode,
    durationSec: job.durationSec,
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const [op] = routeSegments(req, '/api/copy')
  const name = op || 'config'

  if (name === 'config') {
    const provider = getAvatarProvider()
    const missing = avatarMissing()
    return json(res, 200, {
      configured: Boolean(provider?.configured()) && missing.length === 0,
      provider: provider?.id ?? 'heygen',
      voiceMode: 'elevenlabs-sts',
      voiceConfigured: elevenConfigured(),
      missing,
    })
  }

  if (name === 'clips' && req.method === 'GET') {
    try {
      const state = await loadWorkspaceState()
      const brand = String(req.query.brand ?? '')
      const clips = Array.isArray(state?.avatarClips) ? state.avatarClips : []
      const usable = clips.filter((clip) => {
        const row = clip as { brandId?: string; durationSec?: number; outputUrl?: string }
        if (!row.outputUrl) return false
        if (brand && row.brandId !== brand) return false
        const duration = Number(row.durationSec ?? 0)
        return duration >= 25 && duration <= 40
      })
      return json(res, 200, {
        clips: usable,
        insertEvery: 3,
        durationSec: [25, 40],
        transition: 'crossfade',
      })
    } catch (error) {
      return json(res, 500, { error: publicError(error) })
    }
  }

  if (name === 'avatars' && req.method === 'GET') {
    const provider = getAvatarProvider()
    const missing = avatarMissing()
    if (!provider?.configured()) {
      return json(res, 200, { configured: false, missing, groups: [] })
    }
    try {
      const groupId = String(req.query.groupId ?? '')
      const groups = await provider.listGroups()
      const looks = await provider.listLooks(groupId || undefined)
      return json(res, 200, {
        configured: true,
        missing: missing.filter((item) => item !== 'HEYGEN_API_KEY'),
        groups: groups.map((group) => ({
          ...group,
          looks: looks.filter((look) => !group.id || look.groupId === group.id),
        })),
      })
    } catch (error) {
      return json(res, 502, { error: publicError(error), groups: [] })
    }
  }

  if (name === 'upload' && req.method === 'POST') {
    try {
      const parsed = await parseMultipart(req)
      const brand = parsed.fields.brand ?? ''
      const kind = parsed.fields.kind === 'photo' ? 'photo' : 'video'
      if (!isBrandId(brand)) return json(res, 400, { error: 'brand non valido' })
      if (!parsed.file?.buffer.length) return json(res, 400, { error: 'file mancante' })
      if (parsed.file.buffer.length > MAX) return json(res, 413, { error: 'File oltre 4 MB. Caricane uno più corto.' })
      if (kind === 'video') {
        const url = await uploadVideoMp4(brand, parsed.file.buffer, parsed.file.filename || 'source.mp4')
        return json(res, 200, { url })
      }
      const path = `avatars/${brand}/${randomUUID()}-${(parsed.file.filename || 'photo.jpg').replace(/[^\w.-]+/g, '_')}`
      const url = await uploadPublicObject(path, parsed.file.buffer, parsed.file.mimeType || 'image/jpeg')
      return json(res, 200, { url })
    } catch (error) {
      return json(res, 500, { error: publicError(error) })
    }
  }

  if (name === 'jobs') {
    try {
      if (req.method === 'GET') {
        const id = String(req.query.id ?? '')
        if (!id) return json(res, 400, { error: 'id mancante' })
        const job = await readJob(id)
        if (!job) return json(res, 404, { error: 'Job non trovato' })
        const next = await advanceJob(job)
        return json(res, 200, publicJob(next))
      }
      if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' })
      const raw = await readJsonBody(req)
      const body = raw as {
        brandId?: string
        title?: string
        videoUrl?: string
        photoUrls?: string[]
        groupId?: string
        lookId?: string
        durationSec?: number
      }
      const brandId = String(body.brandId ?? '')
      if (!isBrandId(brandId)) return json(res, 400, { error: 'brand non valido' })
      if (!body.videoUrl) return json(res, 400, { error: 'video mancante' })
      const missing = avatarMissing()
      const job = newJob({
        brandId,
        title: String(body.title ?? 'Avatar'),
        videoUrl: String(body.videoUrl),
        photoUrls: Array.isArray(body.photoUrls) ? body.photoUrls.slice(0, 12) : [],
        groupId: String(body.groupId ?? ''),
        lookId: String(body.lookId ?? ''),
        durationSec: Number(body.durationSec) || 30,
      })
      if (missing.length) {
        job.status = 'not_configured'
        job.error = `Non configurato: ${missing.join(', ')}`
        await saveJob(job)
        return json(res, 200, publicJob(job))
      }
      await saveJob(job)
      const started = await advanceJob(job)
      return json(res, 200, publicJob(started))
    } catch (error) {
      return json(res, 500, { error: publicError(error) })
    }
  }

  return json(res, 404, { error: 'Unknown copy op' })
}