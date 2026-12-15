import { getDatabase } from 'firebase-admin/database'
import { adminDb, getAdminApp } from './firebase-admin.js'
import { workspaceId } from './server-env.js'

type WorkspaceDoc = { state?: Record<string, unknown>; updatedAt?: number }

export async function loadWorkspaceState(): Promise<Record<string, unknown> | null> {
  const id = workspaceId()
  let fromRtdb: WorkspaceDoc | null = null
  let fromFirestore: WorkspaceDoc | null = null

  try {
    const snap = await getDatabase(getAdminApp()).ref(`workspaces/${id}`).get()
    if (snap.exists()) fromRtdb = snap.val() as WorkspaceDoc
  } catch {
    fromRtdb = null
  }

  try {
    const doc = await adminDb().collection('workspaces').doc(id).get()
    if (doc.exists) {
      const data = doc.data() as { state?: Record<string, unknown>; updatedAt?: { toMillis?: () => number } }
      const updatedAt = typeof data?.updatedAt?.toMillis === 'function' ? data.updatedAt.toMillis() : 0
      fromFirestore = { state: data?.state, updatedAt }
    }
  } catch {
    fromFirestore = null
  }

  const rtdbAt = fromRtdb?.updatedAt ?? 0
  const fsAt = fromFirestore?.updatedAt ?? 0
  if (fromRtdb?.state && rtdbAt >= fsAt) return fromRtdb.state
  if (fromFirestore?.state) return fromFirestore.state
  if (fromRtdb?.state) return fromRtdb.state
  return null
}
