import type { BrandId, SocialConnStatus, TelegramBrandBot } from '../types'

const ENV_KEYS: Record<
  BrandId,
  { username: keyof ImportMetaEnv; token: keyof ImportMetaEnv }
> = {
  devology: {
    username: 'VITE_TELEGRAM_DEVOLOGY_USERNAME',
    token: 'VITE_TELEGRAM_DEVOLOGY_BOT_TOKEN',
  },
  'manny-flow': {
    username: 'VITE_TELEGRAM_MANIFLOW_USERNAME',
    token: 'VITE_TELEGRAM_MANIFLOW_BOT_TOKEN',
  },
  'beauty-suite': {
    username: 'VITE_TELEGRAM_BEAUTYSUITE_USERNAME',
    token: 'VITE_TELEGRAM_BEAUTYSUITE_BOT_TOKEN',
  },
}

export const TELEGRAM_BRAND_ORDER: BrandId[] = ['devology', 'manny-flow', 'beauty-suite']

export function maskToken(token: string): string {
  if (!token) return ''
  if (token.length <= 10) return '••••••••'
  return `${token.slice(0, 6)}…${token.slice(-4)}`
}

function env(key: keyof ImportMetaEnv): string {
  return (import.meta.env[key] ?? '').trim()
}

export function getTelegramChatId(): string {
  return env('VITE_TELEGRAM_CHAT_ID')
}

export function getBrandTelegramBot(brandId: BrandId): TelegramBrandBot {
  const keys = ENV_KEYS[brandId]
  const username = env(keys.username)
  const botToken = env(keys.token)
  const chatId = getTelegramChatId()
  const status: SocialConnStatus =
    username && botToken && chatId ? 'connected' : botToken || username ? 'demo' : 'disconnected'

  return {
    brandId,
    username: username || fallbackUsername(brandId),
    botToken,
    status,
    fromEnv: Boolean(username && botToken),
  }
}

function fallbackUsername(brandId: BrandId): string {
  if (brandId === 'devology') return '@devology_cf_bot'
  if (brandId === 'manny-flow') return '@maniflow_cf_bot'
  return '@beautysuite_cf_bot'
}

export function getAllTelegramBrandBots(): Record<BrandId, TelegramBrandBot> {
  return {
    devology: getBrandTelegramBot('devology'),
    'manny-flow': getBrandTelegramBot('manny-flow'),
    'beauty-suite': getBrandTelegramBot('beauty-suite'),
  }
}

export function telegramEnvReady(): boolean {
  const chat = getTelegramChatId()
  if (!chat) return false
  return TELEGRAM_BRAND_ORDER.every((id) => {
    const b = getBrandTelegramBot(id)
    return Boolean(b.botToken && b.username)
  })
}
