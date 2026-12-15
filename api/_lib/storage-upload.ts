import { randomUUID } from 'node:crypto'
import { supabaseAdmin } from './supabase-server.js'
import { supabaseStorageBucket } from './server-env.js'
import type { BrandId } from './types.js'

async function uploadToBucket(path: string, buffer: Buffer, contentType: string): Promise<string> {
  const bucket = supabaseStorageBucket()
  const { error } = await supabaseAdmin().storage.from(bucket).upload(path, buffer, {
    contentType,
    cacheControl: '31536000',
    upsert: true,
  })
  if (error) throw error
  const { data } = supabaseAdmin().storage.from(bucket).getPublicUrl(path)
  return data.publicUrl
}

export async function uploadPublicObject(path: string, buffer: Buffer, contentType: string): Promise<string> {
  return uploadToBucket(path, buffer, contentType)
}

export async function uploadVideoMp4(brand: BrandId, buffer: Buffer, filename?: string): Promise<string> {
  const safeName = (filename ?? 'video.mp4').replace(/[^\w.-]+/g, '_')
  const path = `videos/${brand}/${randomUUID()}-${safeName}`
  return uploadToBucket(path, buffer, 'video/mp4')
}