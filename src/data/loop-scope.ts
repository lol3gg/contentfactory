import type { BrandEditableSettings, BrandId, PlatformId } from '../types'
import { BRANDS } from './brands'

/**
 * Perimetro del loop giornaliero (pilota attuale):
 * solo Beauty Suite, 1 video/giorno, pubblicazione solo su TikTok.
 * Devology e Manny Flow restano configurati (bot Telegram inclusi) ma in pausa
 * per l'espansione futura: si riattivano da Parametri (vincolo > 0 + canali).
 */
export const PILOT_BRAND: BrandId = 'beauty-suite'
export const LOOP_SCOPE_VERSION = 'pilot-beauty-tiktok-v2'
export const LOOP_SCOPE_STORAGE_KEY = 'content-factory-loop-scope'
export const PILOT_LOOP_LABEL = 'Beauty Suite · 1 video/giorno · solo TikTok'
export const PAUSED_LABEL = 'In pausa (espansione futura)'

export const PILOT_SCOPE: Record<BrandId, { dailyTarget: number; channelPrefs: Record<PlatformId, boolean> }> = {
  'beauty-suite': { dailyTarget: 1, channelPrefs: { instagram: false, tiktok: true, facebook: false } },
  'manny-flow': { dailyTarget: 0, channelPrefs: { instagram: true, tiktok: true, facebook: true } },
  devology: { dailyTarget: 0, channelPrefs: { instagram: true, tiktok: true, facebook: true } },
}

const PLATFORM_SHORT: Record<PlatformId, string> = { instagram: 'IG', tiktok: 'TikTok', facebook: 'FB' }

/** Un brand è in pausa quando il vincolo giornaliero è 0. */
export function isBrandPaused(settings: BrandEditableSettings | undefined): boolean {
  return !settings || settings.dailyTarget <= 0
}

export function activePlatforms(settings: BrandEditableSettings | undefined): PlatformId[] {
  if (!settings) return []
  return (['instagram', 'tiktok', 'facebook'] as PlatformId[]).filter((p) => settings.channelPrefs?.[p])
}

/** es. "solo TikTok", "IG / TikTok / FB" */
export function platformsLabel(settings: BrandEditableSettings | undefined): string {
  const list = activePlatforms(settings)
  if (list.length === 0) return 'nessun canale'
  if (list.length === 1) return 'solo ' + PLATFORM_SHORT[list[0]]
  return list.map((p) => PLATFORM_SHORT[p]).join(' / ')
}

export function loopLabel(brandId: BrandId, settings: BrandEditableSettings | undefined): string {
  if (isBrandPaused(settings)) return PAUSED_LABEL
  return BRANDS[brandId].name + ' · ' + settings!.dailyTarget + ' video/giorno · ' + platformsLabel(settings)
}

/** Account TikTok collegato e scelta piattaforma (solo TikTok attivo nel pilota). */
export const BEAUTY_TIKTOK_ACCOUNT = '@beautysuite01'
export const BEAUTY_ACCOUNT_STATS = '9 follower · 132 seguiti · 59 mi piace'

export interface PlatformChoice {
  id: PlatformId
  label: string
  connected: boolean
  account?: string
}

export const PLATFORM_CHOICES: PlatformChoice[] = [
  { id: 'tiktok', label: 'TikTok', connected: true, account: BEAUTY_TIKTOK_ACCOUNT },
  { id: 'instagram', label: 'Instagram', connected: false },
  { id: 'facebook', label: 'Facebook', connected: false },
]

export const STANDBY_LABEL = 'Standby · 0 video/giorno · espansione futura'

/** Orario principale della generazione automatica giornaliera del video Beauty Suite (ora italiana). Il sendTime 09:00 della conferma Telegram resta invariato. */
export const DAILY_GENERATION_TIME = '12:00'
export const DAILY_GENERATION_LABEL = 'Ogni giorno alle 12:00 CET · invio su Telegram per pausa pranzo'
export const DAILY_GENERATION_STATUS = 'Generazione automatica impostata · ogni giorno alle 12:00 CET'
export const DAILY_GENERATION_DETAIL =
  '@beautysuite_cf_bot invia a Nicola il consiglio dalla coda con i bottoni «✅ Sì, approvo questo» / «🔄 Altro dalla coda», da valutare nella pausa pranzo 12:30–13:00. Nessuna pubblicazione senza la conferma di Nicola.'
