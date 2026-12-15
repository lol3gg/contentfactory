/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_FIREBASE_ENABLED?: string
  readonly VITE_FIREBASE_API_KEY?: string
  readonly VITE_FIREBASE_AUTH_DOMAIN?: string
  readonly VITE_FIREBASE_PROJECT_ID?: string
  readonly VITE_FIREBASE_STORAGE_BUCKET?: string
  readonly VITE_FIREBASE_MESSAGING_SENDER_ID?: string
  readonly VITE_FIREBASE_APP_ID?: string
  /** Realtime Database — se presente, sync su RTDB invece di Firestore */
  readonly VITE_FIREBASE_DATABASE_URL?: string
  /** Chiave `workspaces/{id}` (RTDB) o documento Firestore — stesso workspace per PC, Vercel e Grok */
  readonly VITE_FIREBASE_WORKSPACE_ID?: string
  readonly VITE_TELEGRAM_CHAT_ID?: string
  readonly VITE_TELEGRAM_DEVOLOGY_USERNAME?: string
  readonly VITE_TELEGRAM_DEVOLOGY_BOT_TOKEN?: string
  readonly VITE_TELEGRAM_MANIFLOW_USERNAME?: string
  readonly VITE_TELEGRAM_MANIFLOW_BOT_TOKEN?: string
  readonly VITE_TELEGRAM_BEAUTYSUITE_USERNAME?: string
  readonly VITE_TELEGRAM_BEAUTYSUITE_BOT_TOKEN?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
