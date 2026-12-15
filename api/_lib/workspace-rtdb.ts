import { adminConfigured, adminRtdb } from './firebase-admin.js'
import { workspaceId } from './server-env.js'

type WorkspacePayload = { state: Record<string, unknown>; updatedAt: number }

function refPath() {
  return `workspaces/${workspaceId()}`
}

export function workspaceAdminReady(): boolean {
  return adminConfigured()
}

export async function loadWorkspaceState(): Promise<WorkspacePayload | null> {
  if (!adminConfigured()) return null
  const snap = await adminRtdb().ref(refPath()).get()
  if (!snap.exists()) return null
  return snap.val() as WorkspacePayload
}

export async function saveWorkspaceState(state: Record<string, unknown>): Promise<void> {
  if (!adminConfigured()) throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON mancante')
  const payload: WorkspacePayload = { state, updatedAt: Date.now() }
  await adminRtdb().ref(refPath()).set(payload)
}