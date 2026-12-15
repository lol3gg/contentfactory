import type { BrandId } from './types.js'

function env(name: string): string {
  return (process.env[name] ?? '').trim()
}

export function agentApiKey(): string {
  return env('CF_AGENT_API_KEY')
}

export function telegramChatId(): string {
  return env('TELEGRAM_CHAT_ID')
}

const TOKEN_ENV: Record<BrandId, string> = {
  'beauty-suite': 'TELEGRAM_BEAUTYSUITE_BOT_TOKEN',
  'manny-flow': 'TELEGRAM_MANIFLOW_BOT_TOKEN',
  devology: 'TELEGRAM_DEVOLOGY_BOT_TOKEN',
}

const USER_ENV: Record<BrandId, string> = {
  'beauty-suite': 'TELEGRAM_BEAUTYSUITE_USERNAME',
  'manny-flow': 'TELEGRAM_MANIFLOW_USERNAME',
  devology: 'TELEGRAM_DEVOLOGY_USERNAME',
}

const WEBHOOK_SECRET_ENV: Record<BrandId, string> = {
  'beauty-suite': 'TELEGRAM_WEBHOOK_SECRET_BEAUTYSUITE',
  'manny-flow': 'TELEGRAM_WEBHOOK_SECRET_MANIFLOW',
  devology: 'TELEGRAM_WEBHOOK_SECRET_DEVOLOGY',
}

export function telegramBotToken(brandId: BrandId): string {
  return env(TOKEN_ENV[brandId])
}

export function telegramUsername(brandId: BrandId): string {
  return env(USER_ENV[brandId])
}

export function telegramWebhookSecret(brandId: BrandId): string {
  return env(WEBHOOK_SECRET_ENV[brandId]) || env('TELEGRAM_WEBHOOK_SECRET')
}

export function supabaseUrl(): string {
  return env('SUPABASE_URL')
}

export function supabaseServiceRoleKey(): string {
  return env('SUPABASE_SERVICE_ROLE_KEY')
}

export function supabaseStorageBucket(): string {
  return env('SUPABASE_STORAGE_BUCKET') || 'content-factory'
}

export function firebaseStorageBucket(): string {
  return env('FIREBASE_STORAGE_BUCKET') || 'content-factory-46bfc.firebasestorage.app'
}

export function firebaseDatabaseUrl(): string {
  return (
    env('FIREBASE_DATABASE_URL') ||
    'https://content-factory-46bfc-default-rtdb.firebaseio.com'
  )
}

export function workspaceId(): string {
  return env('FIREBASE_WORKSPACE_ID') || 'main'
}

export function vercelProductionUrl(): string {
  return env('VERCEL_URL') ? `https://${env('VERCEL_URL')}` : env('CF_PUBLIC_URL')
}

export function telegramConfigured(brandId: BrandId): boolean {
  return Boolean(telegramBotToken(brandId) && telegramChatId())
}

export function elevenlabsApiKey(): string {
  return env('ELEVENLABS_API_KEY')
}

/** Voce default Content Factory — https://elevenlabs.io/voices/tnSpp4vdxKPjI9w0GnoV */
export const ELEVENLABS_DEFAULT_VOICE_ID = 'tnSpp4vdxKPjI9w0GnoV'

export function elevenlabsDefaultVoiceId(): string {
  return env('ELEVENLABS_VOICE_ID') || ELEVENLABS_DEFAULT_VOICE_ID
}

export function heygenApiKey(): string {
  return env('HEYGEN_API_KEY')
}