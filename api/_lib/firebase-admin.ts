import { cert, getApps, initializeApp, type App } from 'firebase-admin/app'
import { getDatabase, type Database } from 'firebase-admin/database'
import { getFirestore, type Firestore } from 'firebase-admin/firestore'
import { getStorage, type Storage } from 'firebase-admin/storage'
import { firebaseDatabaseUrl, firebaseStorageBucket } from './server-env.js'

function loadServiceAccount(): Record<string, unknown> {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim()
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON mancante')
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    parsed = JSON.parse(Buffer.from(raw, 'base64').toString('utf8'))
  }
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON non valido')
  }
  const sa = parsed as Record<string, unknown>
  if (typeof sa.private_key === 'string') {
    sa.private_key = sa.private_key.replace(/\\n/g, '\n')
  }
  return sa
}

export function adminConfigured(): boolean {
  return Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim())
}

let app: App | null = null

export function getAdminApp(): App {
  if (app) return app
  if (getApps().length) {
    app = getApps()[0]!
    return app
  }
  app = initializeApp({
    credential: cert(loadServiceAccount() as Parameters<typeof cert>[0]),
    storageBucket: firebaseStorageBucket(),
    databaseURL: firebaseDatabaseUrl(),
  })
  return app
}

export function adminDb(): Firestore {
  return getFirestore(getAdminApp())
}

export function adminStorage(): Storage {
  return getStorage(getAdminApp())
}

export function adminRtdb(): Database {
  return getDatabase(getAdminApp())
}