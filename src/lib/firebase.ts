import { initializeApp, type FirebaseApp } from 'firebase/app'
import { getDatabase, type Database } from 'firebase/database'
import { getFirestore, type Firestore } from 'firebase/firestore'

function env(name: keyof ImportMetaEnv): string {
  const v = import.meta.env[name]
  return typeof v === 'string' ? v.trim() : ''
}

export function firebaseConfigured(): boolean {
  if (env('VITE_FIREBASE_ENABLED') === 'false') return false
  return Boolean(
    env('VITE_FIREBASE_API_KEY') &&
      env('VITE_FIREBASE_PROJECT_ID') &&
      env('VITE_FIREBASE_APP_ID'),
  )
}

export function firebaseWorkspaceId(): string {
  return env('VITE_FIREBASE_WORKSPACE_ID') || 'main'
}

/** Se imposti `VITE_FIREBASE_DATABASE_URL` usi Realtime Database (come in console Firebase). */
export function useRealtimeDatabase(): boolean {
  return Boolean(env('VITE_FIREBASE_DATABASE_URL'))
}

let app: FirebaseApp | null = null
let db: Firestore | null = null
let rtdb: Database | null = null

function firebaseApp(): FirebaseApp | null {
  if (!firebaseConfigured()) return null
  if (app) return app
  const databaseURL = env('VITE_FIREBASE_DATABASE_URL')
  app = initializeApp({
    apiKey: env('VITE_FIREBASE_API_KEY'),
    authDomain: env('VITE_FIREBASE_AUTH_DOMAIN'),
    projectId: env('VITE_FIREBASE_PROJECT_ID'),
    storageBucket: env('VITE_FIREBASE_STORAGE_BUCKET'),
    messagingSenderId: env('VITE_FIREBASE_MESSAGING_SENDER_ID'),
    appId: env('VITE_FIREBASE_APP_ID'),
    ...(databaseURL ? { databaseURL } : {}),
  })
  return app
}

export function getFirebaseDb(): Firestore | null {
  if (!firebaseConfigured() || useRealtimeDatabase()) return null
  if (db) return db
  const a = firebaseApp()
  if (!a) return null
  db = getFirestore(a)
  return db
}

export function getFirebaseRtdb(): Database | null {
  if (!firebaseConfigured() || !useRealtimeDatabase()) return null
  if (rtdb) return rtdb
  const a = firebaseApp()
  if (!a) return null
  rtdb = getDatabase(a)
  return rtdb
}