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

export async function loadFactoryStateFromCloud(): Promise<FactoryState | null> {
  if (useRealtimeDatabase()) return loadFactoryStateFromRtdb()
  return loadFactoryStateFromFirestore()
}

export async function pushFactoryStateToCloud(state: FactoryState): Promise<void> {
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

export function subscribeFactoryStateFromCloud(
  onRemote: (state: FactoryState | null) => void,
  onError?: (err: unknown) => void,
): (() => void) | null {
  if (useRealtimeDatabase()) return subscribeFactoryStateFromRtdb(onRemote, onError)
  return subscribeFactoryStateFromFirestore(onRemote, onError)
}