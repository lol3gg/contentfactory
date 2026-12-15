import { randomUUID } from 'node:crypto'
import { supabaseAdmin } from './supabase-server.js'
import { workspaceId } from './server-env.js'
import type { AgentQueueItem, AgentQueueStatus, BrandId } from './types.js'

function rowToItem(row: Record<string, unknown>): AgentQueueItem {
  return {
    id: String(row.id),
    brand: row.brand as BrandId,
    title: String(row.title),
    topic: String(row.topic),
    videoUrl: String(row.video_url),
    status: row.status as AgentQueueStatus,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    ...(row.post_url ? { postUrl: String(row.post_url) } : {}),
  }
}

export async function addQueueItem(input: {
  brand: BrandId
  title: string
  topic: string
  videoUrl: string
}): Promise<AgentQueueItem> {
  const now = new Date().toISOString()
  const id = randomUUID()
  const row = {
    id,
    workspace_id: workspaceId(),
    brand: input.brand,
    title: input.title,
    topic: input.topic,
    video_url: input.videoUrl,
    status: 'in_coda' as const,
    created_at: now,
    updated_at: now,
  }
  const { error } = await supabaseAdmin().from('cf_queue_item').insert(row)
  if (error) throw error
  return rowToItem(row)
}

export async function listQueue(brand: BrandId): Promise<AgentQueueItem[]> {
  const { data, error } = await supabaseAdmin()
    .from('cf_queue_item')
    .select('*')
    .eq('workspace_id', workspaceId())
    .eq('brand', brand)
    .order('created_at', { ascending: true })
  if (error) throw error
  return (data ?? []).map((r) => rowToItem(r as Record<string, unknown>))
}

export async function getQueueItem(id: string): Promise<AgentQueueItem | null> {
  const { data, error } = await supabaseAdmin()
    .from('cf_queue_item')
    .select('*')
    .eq('workspace_id', workspaceId())
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  if (!data) return null
  return rowToItem(data as Record<string, unknown>)
}

export async function updateQueueStatus(
  id: string,
  status: AgentQueueStatus,
  patch?: { postUrl?: string },
): Promise<AgentQueueItem | null> {
  const existing = await getQueueItem(id)
  if (!existing) return null
  const updated_at = new Date().toISOString()
  const update: Record<string, unknown> = { status, updated_at }
  if (patch?.postUrl !== undefined) update.post_url = patch.postUrl
  const { error } = await supabaseAdmin()
    .from('cf_queue_item')
    .update(update)
    .eq('workspace_id', workspaceId())
    .eq('id', id)
  if (error) throw error
  return {
    ...existing,
    status,
    updatedAt: updated_at,
    ...(patch?.postUrl !== undefined ? { postUrl: patch.postUrl } : {}),
  }
}

export async function nextInQueue(brand: BrandId, afterId?: string): Promise<AgentQueueItem | null> {
  const all = (await listQueue(brand)).filter((q) => q.status === 'in_coda')
  if (!all.length) return null
  if (!afterId) return all[0]!
  const idx = all.findIndex((q) => q.id === afterId)
  if (idx < 0) return all[0]!
  return all[(idx + 1) % all.length]!
}