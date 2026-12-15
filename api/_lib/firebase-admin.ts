import { cert, getApps, initializeApp, type App } from 'firebase-admin/app'
import { getDatabase, type Database } from 'firebase-admin/database'
import { getFirestore, type Firestore } from 'firebase-admin/firestore'
import { getStorage, type Storage } from 'firebase-admin/storage'
import { firebaseDatabaseUrl, firebaseStorageBucket } from './server-env.js'

function loadServiceAccount(): Record<string, unknown> {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON mancante')
  return JSON.parse(raw) as Record<string, unknown>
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