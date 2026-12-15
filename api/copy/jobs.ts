import type { VercelRequest, VercelResponse } from '@vercel/node'
import { json } from '../_lib/http.js'
import { advanceJob, newJob, readJob, saveJob } from '../_lib/avatar-jobs.js'
import { avatarMissing } from '../_lib/avatar-provider.js'
import { publicError } from '../_lib/public-error.js'
import { isBrandId } from '../_lib/types.js'

export default async function handler(req: VercelRequest, res: VercelResponse) {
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
    const body = (req.body ?? {}) as {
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
