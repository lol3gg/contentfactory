import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore'
import type { FactoryState } from '../types'
import { firebaseConfigured, firebaseWorkspaceId, getFirebaseDb } from './firebase'
import { restoreFactoryState, stateForPersistence } from './storage'

const COLLECTION = 'workspaces'

function workspaceRef() {
  const db = getFirebaseDb()
  if (!db) return null
  return doc(db, COLLECTION, firebaseWorkspaceId())
}

export async function loadFactoryStateFromFirestore(): Promise<FactoryState | null> {
  if (!firebaseConfigured()) return null
  const ref = workspaceRef()
  if (!ref) return null
  const snap = await getDoc(ref)
  if (!snap.exists()) return null
  const data = snap.data() as { state?: FactoryState }
  if (!data.state) return null
  return restoreFactoryState(data.state)
}

export async function pushFactoryStateToFirestore(state: FactoryState): Promise<void> {
  if (!firebaseConfigured()) return
  const ref = workspaceRef()
  if (!ref) return
  await setDoc(
    ref,
    {
      state: stateForPersistence(state),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  )
}

/** Ascolta aggiornamenti remoti (es. secondo browser / Grok su Vercel). */
export function subscribeFactoryStateFromFirestore(
  onRemote: (state: FactoryState | null) => void,
  onError?: (err: unknown) => void,
): Unsubscribe | null {
  if (!firebaseConfigured()) return null
  const ref = workspaceRef()
  if (!ref) return null
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onRemote(null)
        return
      }
      const data = snap.data() as { state?: FactoryState }
      if (!data.state) {
        onRemote(null)
        return
      }
      if (snap.metadata.hasPendingWrites) return
      const restored = restoreFactoryState(data.state)
      if (restored) onRemote(restored)
    },
    (err) => onError?.(err),
  )
}