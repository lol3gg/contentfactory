import type { BrandId } from '../types'

export type TelegramServerStatus = {
  ready: boolean
  chatConfigured: boolean
  chatIdSuffix: string
  brands: Record<BrandId, { username: string; live: boolean }>
}

let statusCache: TelegramServerStatus | null = null

export async function refreshTelegramServerStatus(): Promise<TelegramServerStatus> {
  try {
    const res = await fetch('/api/telegram/status')
    if (!res.ok) throw new Error('status')
    statusCache = (await res.json()) as TelegramServerStatus
  } catch {
    statusCache = {
      ready: false,
      chatConfigured: false,
      chatIdSuffix: '',
      brands: {
        devology: { username: '@devology_cf_bot', live: false },
        'manny-flow': { username: '@maniflow_cf_bot', live: false },
        'beauty-suite': { username: '@beautysuite_cf_bot', live: false },
      },
    }
  }
  return statusCache
}

export function getTelegramServerStatus(): TelegramServerStatus | null {
  return statusCache
}

export async function telegramClientOp(
  brandId: BrandId,
  op: string,
  payload: Record<string, unknown> = {},
): Promise<{ ok: boolean; mode: 'live' | 'demo'; message?: string }> {
  const res = await fetch('/api/telegram/client', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ brandId, op, payload }),
  })
  return (await res.json().catch(() => ({ ok: false, mode: 'demo' as const, message: 'rete' }))) as {
    ok: boolean
    mode: 'live' | 'demo'
    message?: string
  }
}

export interface TelegramUpdate {
  update_id: number
  message?: { date: number; text?: string; chat: { id: number } }
  callback_query?: { id: string; data?: string; message?: { date: number; chat: { id: number } } }
}

export async function pollTelegramUpdates(
  brandId: BrandId,
  offset?: number,
  minDate?: number,
): Promise<TelegramUpdate[]> {
  const res = await fetch('/api/telegram/poll', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ brandId, offset, minDate }),
  })
  if (!res.ok) return []
  const data = (await res.json()) as { updates?: TelegramUpdate[] }
  return data.updates ?? []
}