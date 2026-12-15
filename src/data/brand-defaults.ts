import { BEAUTY_COLORS, BEAUTY_LOGO_FULL } from './beauty-colors'
import { DAILY_GENERATION_TIME, PILOT_SCOPE } from './loop-scope'
import { DEFAULT_FORMATS_BY_BRAND } from './video-formats'
import type { VideoFormatId } from '../types'
import type {
  BrandEditableSettings,
  BrandId,
  ConnectionsConfig,
  PlatformId,
  SocialConnection,
} from '../types'

export function defaultBrandSettings(dailyTarget = 2, brandId?: keyof typeof DEFAULT_FORMATS_BY_BRAND): BrandEditableSettings {
  const allowed = (brandId ? DEFAULT_FORMATS_BY_BRAND[brandId] : ['motion-2d']) as VideoFormatId[]
  return {
    dailyTarget,
    preferredWindows: 'Lun–Ven · 08:00–09:30 · 12:30–13:30 · 18:00–20:00',
    channelPrefs: { instagram: true, tiktok: true, facebook: true },
    autoPublishAtBestTime: true,
    videoFormat: allowed[0] ?? 'motion-2d',
    allowedFormats: [...allowed],
    fontFamily: 'DM Sans',
  }
}

export const DEFAULT_BRAND_SETTINGS: Record<BrandId, BrandEditableSettings> = {
  'beauty-suite': {
    ...defaultBrandSettings(PILOT_SCOPE['beauty-suite'].dailyTarget, 'beauty-suite'),
    channelPrefs: { ...PILOT_SCOPE['beauty-suite'].channelPrefs },
    generationTime: DAILY_GENERATION_TIME,
    accentOverride: BEAUTY_COLORS.primary,
    logoUrl: BEAUTY_LOGO_FULL,
  },
  'manny-flow': {
    ...defaultBrandSettings(PILOT_SCOPE['manny-flow'].dailyTarget, 'manny-flow'),
  },
  devology: {
    ...defaultBrandSettings(PILOT_SCOPE.devology.dailyTarget, 'devology'),
  },
}

function conn(
  platform: PlatformId,
  label: string,
  status: SocialConnection['status'] = 'disconnected',
): SocialConnection {
  return {
    platform,
    status,
    accountLabel: label,
    lastSync: status === 'disconnected' ? null : new Date().toISOString(),
    apiKeyHint: '',
  }
}

/** Pilota: solo Beauty Suite × TikTok connesso. Altri brand/piattaforme in standby. */
export const DEFAULT_SOCIAL: Record<BrandId, Record<PlatformId, SocialConnection>> = {
  'beauty-suite': {
    instagram: conn('instagram', '@beautysuite.app', 'disconnected'),
    tiktok: conn('tiktok', '@beautysuite', 'connected'),
    facebook: conn('facebook', 'Beauty Suite Page', 'disconnected'),
  },
  'manny-flow': {
    instagram: conn('instagram', '@mannyflow.app', 'disconnected'),
    tiktok: conn('tiktok', '@mannyflow', 'disconnected'),
    facebook: conn('facebook', 'Manny Flow Page', 'disconnected'),
  },
  devology: {
    instagram: conn('instagram', '@devologysystem', 'disconnected'),
    tiktok: conn('tiktok', '@devologysystem', 'disconnected'),
    facebook: conn('facebook', 'Devology System', 'disconnected'),
  },
}

/** Destinatario legacy WhatsApp (Telegram è il canale principale di conferma) */
export const MESSENGER_RECIPIENT = '+39 379 124 3514'

export const DEFAULT_MESSENGER = {
  channel: 'telegram' as const,
  enabled: true,
  sendTime: '09:00',
  webhookUrl: '',
  botTokenHint: '',
  recipientHint: MESSENGER_RECIPIENT,
}

export const DEFAULT_CONNECTIONS: ConnectionsConfig = {
  telegram: {
    botToken: '',
    chatId: '',
    sendTime: '09:00',
    status: 'demo',
    guideDone: false,
    bots: undefined,
  },
  tiktok: {
    provider: 'browser',
    browserSessionHint: '',
    clientKey: '',
    clientSecret: '',
    status: 'demo',
    lastUploadAt: null,
  },
  instagram: {
    appId: '',
    appSecret: '',
    igBusinessAccountId: '',
    pageId: '',
    status: 'demo',
  },
  facebook: {
    pageId: '',
    pageAccessToken: '',
    status: 'demo',
  },
}
