import type { VercelRequest, VercelResponse } from '@vercel/node'
import { json, requireAgentKey } from '../_lib/http.js'
import { parseMultipart } from '../_lib/multipart.js'
import { addQueueItem } from '../_lib/queue-store.js'
import { routeSegments } from '../_lib/route-op.js'
import { uploadVideoMp4 } from '../_lib/storage-upload.js'
import { sendVideoWithApprovalButtons } from '../_lib/telegram-server.js'
import { listQueue, updateQueueStatus } from '../_lib/queue-store.js'
import { isBrandId } from '../_lib/types.js'
import type { AgentQueueStatus } from '../_lib/types.js'

export const config = { api: { bodyParser: false } }

const STATUSES: AgentQueueStatus[] = ['in_coda', 'approvato', 'pubblicato', 'annullato']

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

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const [op] = routeSegments(req, '/api/queue')

  if ((!op || op === 'list') && req.method === 'GET') {
    if (!requireAgentKey(req, res)) return
    const brand = String(req.query.brand ?? '')
    if (!isBrandId(brand)) return json(res, 400, { error: 'brand obbligatorio (beauty-suite | manny-flow | devology)' })
    try {
      const items = await listQueue(brand)
      return json(res, 200, { brand, items })
    } catch (e) {
      return json(res, 500, { error: e instanceof Error ? e.message : 'Errore server' })
    }
  }

  if (op === 'add' && req.method === 'POST') {
    if (!requireAgentKey(req, res)) return
    try {
      let brand = ''
      let title = ''
      let topic = ''
      let videoUrl = ''
      const ct = String(req.headers['content-type'] ?? '')
      if (ct.includes('multipart/form-data')) {
        const parsed = await parseMultipart(req)
        brand = parsed.fields.brand ?? ''
        title = parsed.fields.title ?? ''
        topic = parsed.fields.topic ?? parsed.fields.argomento ?? ''
        videoUrl = parsed.fields.videoUrl ?? ''
        if (parsed.file?.buffer.length) {
          if (!isBrandId(brand)) return json(res, 400, { error: 'brand obbligatorio per upload file' })
          videoUrl = await uploadVideoMp4(brand, parsed.file.buffer, parsed.file.filename)
        }
      } else {
        const body = await readJsonBody(req)
        brand = String(body.brand ?? '')
        title = String(body.title ?? '')
        topic = String(body.topic ?? body.argomento ?? '')
        videoUrl = String(body.videoUrl ?? '')
      }
      if (!isBrandId(brand)) return json(res, 400, { error: 'brand non valido' })
      if (!title.trim()) return json(res, 400, { error: 'title obbligatorio' })
      if (!videoUrl.trim()) return json(res, 400, { error: 'videoUrl o file video obbligatorio' })
      const item = await addQueueItem({
        brand,
        title: title.trim(),
        topic: topic.trim(),
        videoUrl: videoUrl.trim(),
      })
      const notify = String(req.query.notify ?? '1') !== '0'
      if (notify && brand === 'beauty-suite') {
        try {
          await sendVideoWithApprovalButtons(item)
        } catch {
          /* optional */
        }
      }
      return json(res, 201, { item })
    } catch (e) {
      return json(res, 500, { error: e instanceof Error ? e.message : 'Errore server' })
    }
  }

  if (op === 'status' && req.method === 'POST') {
    if (!requireAgentKey(req, res)) return
    const body =
      req.body && typeof req.body === 'object' ? req.body : await readJsonBody(req)
    const id = String(body?.id ?? '')
    const status = String(body?.status ?? '') as AgentQueueStatus
    const postUrl = body?.post_url !== undefined ? String(body.post_url) : undefined
    if (!id) return json(res, 400, { error: 'id obbligatorio' })
    if (!STATUSES.includes(status)) return json(res, 400, { error: 'status non valido' })
    try {
      const updated = await updateQueueStatus(id, status, { postUrl })
      if (!updated) return json(res, 404, { error: 'Video non trovato' })
      return json(res, 200, { item: updated })
    } catch (e) {
      return json(res, 500, { error: e instanceof Error ? e.message : 'Errore server' })
    }
  }

  return json(res, 404, { error: 'Unknown queue op' })
}