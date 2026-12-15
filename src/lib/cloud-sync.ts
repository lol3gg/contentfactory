import type { FactoryState } from '../types'
import {
  loadFactoryStateViaWorkspaceApi,
  pushFactoryStateViaWorkspaceApi,
  subscribeFactoryStateViaWorkspaceApi,
  workspaceUsesAdminSync,
} from './workspace-api-sync'

export type CloudSyncMode = 'admin' | 'none'

let syncMode: CloudSyncMode | null = null

export async function resolveCloudSyncMode(): Promise<CloudSyncMode> {
  if (syncMode) return syncMode
  syncMode = (await workspaceUsesAdminSync()) ? 'admin' : 'none'
  return syncMode
}

export async function loadFactoryStateFromCloud(): Promise<FactoryState | null> {
  if ((await resolveCloudSyncMode()) !== 'admin') {
    throw new Error('Supabase non configurato su Vercel')
  }
  return loadFactoryStateViaWorkspaceApi()
}

export async function pushFactoryStateToCloud(state: FactoryState): Promise<void> {
  if ((await resolveCloudSyncMode()) !== 'admin') {
    throw new Error('Supabase non configurato su Vercel')
  }
  await pushFactoryStateViaWorkspaceApi(state)
}

export async function subscribeFactoryStateFromCloud(
  onRemote: (state: FactoryState | null) => void,
  onError?: (err: unknown) => void,
): Promise<(() => void) | null> {
  if ((await resolveCloudSyncMode()) !== 'admin') return null
  return subscribeFactoryStateViaWorkspaceApi(onRemote, onError)
}
