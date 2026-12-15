import { DAILY_GENERATION_TIME, PILOT_SCOPE } from './loop-scope'
import type {
  BrandEditableSettings,
  BrandId,
  ConnectionsConfig,
  PlatformId,
  SocialConnection,
} from '../types'

export function defaultBrandSettings(dailyTarget = 2): BrandEditableSettings {
  return {
    dailyTarget,
    toneNotes: '',
    targetNotes: '',
    preferredWindows: 'Lun–Ven · 08:00–09:30 · 12:30–13:30 · 18:00–20:00',
    channelPrefs: { instagram: true, tiktok: true, facebook: true },
    autoPublishAtBestTime: true,
  }
}

export const DEFAULT_BRAND_SETTINGS: Record<BrandId, BrandEditableSettings> = {
  'beauty-suite': {
    ...defaultBrandSettings(PILOT_SCOPE['beauty-suite'].dailyTarget),
    channelPrefs: { ...PILOT_SCOPE['beauty-suite'].channelPrefs },
    generationTime: DAILY_GENERATION_TIME,
    toneNotes: 'Diretto ai titolari di centri estetici. Pain → fix, zero fluff.',
    targetNotes: 'Titolari centri estetici · agenda, pricing, KPI salone.',
  },
  'manny-flow': {
    ...defaultBrandSettings(PILOT_SCOPE['manny-flow'].dailyTarget),
    toneNotes: 'Tono cantiere: concreto, timbri, costi e ore.',
    targetNotes: 'Titolari imprese edili · rapportini, SAL, documentazione.',
  },
  devology: {
    ...defaultBrandSettings(PILOT_SCOPE.devology.dailyTarget),
    toneNotes: 'Pragmatico e trasparente: “parli con chi sviluppa”. Niente template.',
    targetNotes: 'PMI B2B stanche di Excel/WhatsApp · software su misura e automazioni AI.',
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
    facebook: conn('facebook', 'Maniflow Page', 'disconnected'),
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
