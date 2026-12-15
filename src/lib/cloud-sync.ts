import type { FactoryState } from '../types'
import { useRealtimeDatabase } from './firebase'
import {
  loadFactoryStateFromFirestore,
  pushFactoryStateToFirestore,
  subscribeFactoryStateFromFirestore,
} from './firestore-sync'
import {
  loadFactoryStateFromRtdb,
  markRtdbLocalWrite,
  pushFactoryStateToRtdb,
  subscribeFactoryStateFromRtdb,
} from './rtdb-sync'
import {
  loadFactoryStateViaWorkspaceApi,
  pushFactoryStateViaWorkspaceApi,
  subscribeFactoryStateViaWorkspaceApi,
  workspaceUsesAdminSync,
} from './workspace-api-sync'

export type CloudSyncMode = 'admin' | 'direct'

let syncMode: CloudSyncMode | null = null

export async function resolveCloudSyncMode(): Promise<CloudSyncMode> {
  if (syncMode) return syncMode
  if (await workspaceUsesAdminSync()) {
    syncMode = 'admin'
    return 'admin'
  }
  syncMode = 'direct'
  return 'direct'
}

export async function loadFactoryStateFromCloud(): Promise<FactoryState | null> {
  if ((await resolveCloudSyncMode()) === 'admin') {
    return loadFactoryStateViaWorkspaceApi()
  }
  if (useRealtimeDatabase()) return loadFactoryStateFromRtdb()
  return loadFactoryStateFromFirestore()
}

export async function pushFactoryStateToCloud(state: FactoryState): Promise<void> {
  if ((await resolveCloudSyncMode()) === 'admin') {
    await pushFactoryStateViaWorkspaceApi(state)
    return
  }
  if (useRealtimeDatabase()) {
    markRtdbLocalWrite(true)
    try {
      await pushFactoryStateToRtdb(state)
    } finally {
      setTimeout(() => markRtdbLocalWrite(false), 1200)
    }
    return
  }
  return pushFactoryStateToFirestore(state)
}

export async function subscribeFactoryStateFromCloud(
  onRemote: (state: FactoryState | null) => void,
  onError?: (err: unknown) => void,
): Promise<(() => void) | null> {
  if ((await resolveCloudSyncMode()) === 'admin') {
    return subscribeFactoryStateViaWorkspaceApi(onRemote, onError)
  }
  if (useRealtimeDatabase()) return subscribeFactoryStateFromRtdb(onRemote, onError)
  return subscribeFactoryStateFromFirestore(onRemote, onError)
}