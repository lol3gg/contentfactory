import { getDatabase } from 'firebase-admin/database'
import { adminDb, getAdminApp } from './firebase-admin.js'
import { workspaceId } from './server-env.js'
import { loadWorkspaceState } from './workspace-state.js'

export async function patchWorkspaceState(
  mutate: (state: Record<string, unknown>) => void,
): Promise<Record<string, unknown>> {
  const current = (await loadWorkspaceState()) ?? {}
  const next = { ...current }
  mutate(next)
  const id = workspaceId()
  const updatedAt = Date.now()
  await getDatabase(getAdminApp()).ref(`workspaces/${id}`).set({ state: next, updatedAt })
  await adminDb()
    .collection('workspaces')
    .doc(id)
    .set({ state: next, updatedAt: new Date(updatedAt) }, { merge: true })
  return next
}
