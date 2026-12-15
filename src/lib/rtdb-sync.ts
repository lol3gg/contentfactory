import { get, onValue, ref, set, type Unsubscribe } from 'firebase/database'
import type { FactoryState } from '../types'
import { firebaseConfigured, firebaseWorkspaceId, getFirebaseRtdb } from './firebase'
import { restoreFactoryState, stateForPersistence } from './storage'

type WorkspacePayload = { state: FactoryState; updatedAt: number }

function workspacePath() {
  return `workspaces/${firebaseWorkspaceId()}`
}

export async function loadFactoryStateFromRtdb(): Promise<FactoryState | null> {
  if (!firebaseConfigured()) return null
  const rtdb = getFirebaseRtdb()
  if (!rtdb) return null
  const snap = await get(ref(rtdb, workspacePath()))
  if (!snap.exists()) return null
  const data = snap.val() as WorkspacePayload
  if (!data?.state) return null
  return restoreFactoryState(data.state)
}

export async function pushFactoryStateToRtdb(state: FactoryState): Promise<void> {
  if (!firebaseConfigured()) return
  const rtdb = getFirebaseRtdb()
  if (!rtdb) return
  const payload: WorkspacePayload = {
    state: stateForPersistence(state),
    updatedAt: Date.now(),
  }
  await set(ref(rtdb, workspacePath()), payload)
}

let pendingLocalWrite = false

export function subscribeFactoryStateFromRtdb(
  onRemote: (state: FactoryState | null) => void,
  onError?: (err: unknown) => void,
): Unsubscribe | null {
  if (!firebaseConfigured()) return null
  const rtdb = getFirebaseRtdb()
  if (!rtdb) return null
  return onValue(
    ref(rtdb, workspacePath()),
    (snap) => {
      if (pendingLocalWrite) return
      if (!snap.exists()) {
        onRemote(null)
        return
      }
      const data = snap.val() as WorkspacePayload
      if (!data?.state) {
        onRemote(null)
        return
      }
      const restored = restoreFactoryState(data.state)
      if (restored) onRemote(restored)
    },
    (err) => onError?.(err),
  )
}

export function markRtdbLocalWrite(active: boolean) {
  pendingLocalWrite = active
}