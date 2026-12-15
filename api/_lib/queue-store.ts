import { randomUUID } from 'node:crypto'
import { adminDb } from './firebase-admin.js'
import { workspaceId } from './server-env.js'
import type { AgentQueueItem, AgentQueueStatus, BrandId } from './types.js'

function collectionRef() {
  return adminDb().collection('workspaces').doc(workspaceId()).collection('queueItems')
}

export async function addQueueItem(input: {
  brand: BrandId
  title: string
  topic: string
  videoUrl: string
}): Promise<AgentQueueItem> {
  const now = new Date().toISOString()
  const id = randomUUID()
  const item: AgentQueueItem = {
    id,
    brand: input.brand,
    title: input.title,
    topic: input.topic,
    videoUrl: input.videoUrl,
    status: 'in_coda',
    createdAt: now,
    updatedAt: now,
  }
  await collectionRef().doc(id).set(item)
  return item
}

export async function listQueue(brand: BrandId): Promise<AgentQueueItem[]> {
  const snap = await collectionRef().where('brand', '==', brand).orderBy('createdAt', 'asc').get()
  return snap.docs.map((d) => d.data() as AgentQueueItem)
}

export async function getQueueItem(id: string): Promise<AgentQueueItem | null> {
  const snap = await collectionRef().doc(id).get()
  if (!snap.exists) return null
  return snap.data() as AgentQueueItem
}

export async function updateQueueStatus(
  id: string,
  status: AgentQueueStatus,
  patch?: { postUrl?: string },
): Promise<AgentQueueItem | null> {
  const ref = collectionRef().doc(id)
  const snap = await ref.get()
  if (!snap.exists) return null
  const next = {
    ...(snap.data() as AgentQueueItem),
    status,
    updatedAt: new Date().toISOString(),
    ...(patch?.postUrl !== undefined ? { postUrl: patch.postUrl } : {}),
  }
  await ref.set(next, { merge: true })
  return next
}

export async function nextInQueue(brand: BrandId, afterId?: string): Promise<AgentQueueItem | null> {
  const all = (await listQueue(brand)).filter((q) => q.status === 'in_coda')
  if (!all.length) return null
  if (!afterId) return all[0]!
  const idx = all.findIndex((q) => q.id === afterId)
  if (idx < 0) return all[0]!
  return all[(idx + 1) % all.length]!
}