import type { BrandId, SocialConnStatus, TelegramBrandBot } from '../types'
import { getTelegramServerStatus, refreshTelegramServerStatus } from './telegram-client'

export const TELEGRAM_BRAND_ORDER: BrandId[] = ['devology', 'manny-flow', 'beauty-suite']

export function maskToken(_token: string): string {
  return 'server-only'
}

function fallbackUsername(brandId: BrandId): string {
  if (brandId === 'devology') return '@devology_cf_bot'
  if (brandId === 'manny-flow') return '@maniflow_cf_bot'
  return '@beautysuite_cf_bot'
}

export function getBrandTelegramBot(brandId: BrandId): TelegramBrandBot {
  const st = getTelegramServerStatus()?.brands[brandId]
  const username = st?.username || fallbackUsername(brandId)
  const live = Boolean(st?.live)
  const status: SocialConnStatus = live ? 'connected' : 'demo'

  return {
    brandId,
    username,
    botToken: '',
    status,
    fromEnv: live,
  }
}

export function getAllTelegramBrandBots(): Record<BrandId, TelegramBrandBot> {
  return {
    devology: getBrandTelegramBot('devology'),
    'manny-flow': getBrandTelegramBot('manny-flow'),
    'beauty-suite': getBrandTelegramBot('beauty-suite'),
  }
}

export function telegramEnvReady(): boolean {
  const st = getTelegramServerStatus()
  return Boolean(st?.ready && st.chatConfigured)
}

/** Chat ID non esposto al browser — solo suffisso in UI. */
export function getTelegramChatId(): string {
  return getTelegramServerStatus()?.chatConfigured ? 'server' : ''
}

export { refreshTelegramServerStatus }