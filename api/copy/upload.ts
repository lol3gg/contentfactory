import type { VercelRequest, VercelResponse } from '@vercel/node'
import { json } from '../_lib/http.js'
import { parseMultipart } from '../_lib/multipart.js'
import { uploadVideoMp4 } from '../_lib/storage-upload.js'
import { adminStorage } from '../_lib/firebase-admin.js'
import { firebaseStorageBucket } from '../_lib/server-env.js'
import { isBrandId } from '../_lib/types.js'
import { randomUUID } from 'node:crypto'
import { publicError } from '../_lib/public-error.js'

export const config = { api: { bodyParser: false } }

const MAX = 4_000_000

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') return json(res, 405, { error: 'Method not allowed' })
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
    const bucket = adminStorage().bucket(firebaseStorageBucket())
    const path = `avatars/${brand}/${randomUUID()}-${(parsed.file.filename || 'photo.jpg').replace(/[^\w.-]+/g, '_')}`
    const file = bucket.file(path)
    await file.save(parsed.file.buffer, {
      metadata: { contentType: parsed.file.mimeType || 'image/jpeg', cacheControl: 'public,max-age=31536000' },
    })
    await file.makePublic()
    return json(res, 200, { url: `https://storage.googleapis.com/${bucket.name}/${path}` })
  } catch (error) {
    return json(res, 500, { error: publicError(error) })
  }
}
