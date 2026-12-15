import { randomUUID } from 'node:crypto'
import { adminStorage } from './firebase-admin.js'
import { firebaseStorageBucket } from './server-env.js'
import type { BrandId } from './types.js'

export async function uploadPublicObject(path: string, buffer: Buffer, contentType: string): Promise<string> {
  const bucket = adminStorage().bucket(firebaseStorageBucket())
  const file = bucket.file(path)
  await file.save(buffer, { metadata: { contentType, cacheControl: 'public,max-age=31536000' } })
  await file.makePublic()
  return `https://storage.googleapis.com/${bucket.name}/${path}`
}

export async function uploadVideoMp4(brand: BrandId, buffer: Buffer, filename?: string): Promise<string> {
  const safeName = (filename ?? 'video.mp4').replace(/[^\w.-]+/g, '_')
  const path = `videos/${brand}/${randomUUID()}-${safeName}`
  const bucket = adminStorage().bucket(firebaseStorageBucket())
  const file = bucket.file(path)
  await file.save(buffer, {
    metadata: { contentType: 'video/mp4', cacheControl: 'public,max-age=31536000' },
  })
  await file.makePublic()
  return `https://storage.googleapis.com/${bucket.name}/${path}`
}