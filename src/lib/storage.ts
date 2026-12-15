import {
  DEFAULT_BRAND_SETTINGS,
  DEFAULT_CONNECTIONS,
  DEFAULT_MESSENGER,
  DEFAULT_SOCIAL,
} from '../data/brand-defaults'
import { createDefaultPersonalProfile } from '../data/personal-demo'
import {
  LOOP_SCOPE_STORAGE_KEY,
  LOOP_SCOPE_VERSION,
  PILOT_BRAND,
  PILOT_SCOPE,
} from '../data/loop-scope'
import { BEAUTY_COLORS, BEAUTY_LOGO_FULL, LEGACY_BEAUTY_COLORS } from '../data/beauty-colors'
import { VIDEO_FORMAT_OPTIONS } from '../data/video-formats'
import { withPublishedPerformance } from './brand-feed'
import { ensurePublishPackage } from './publish-pack'
import { ensureTargetScore } from './target-score'
import { withBeauty3dVideo } from '../data/beauty-3d-video'
import { withBeautyNoShowVideo } from '../data/beauty-noshow-video'
import type { BrandId, FactoryState } from '../types'

const KEY = 'devology-content-factory-v8'
const LEGACY_KEYS = ['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7'].map((v) => 'devology-content-factory-' + v)

export function loadState(): FactoryState | null {
  try {
    let raw = localStorage.getItem(KEY)
    if (!raw) {
      // Migrazione v8 (rimuove il video 3D di test vid-bs-3d-poc e i demo): recupera lo stato precedente, poi elimina le chiavi legacy (video demo in cache)
      for (const k of [...LEGACY_KEYS].reverse()) {
        const legacy = localStorage.getItem(k)
        if (legacy && !raw) raw = legacy
      }
    }
    LEGACY_KEYS.forEach((k) => localStorage.removeItem(k))
    if (!raw) return null
    return restoreFactoryState(JSON.parse(raw) as FactoryState)
  } catch {
    return null
  }
}

/** Stato pronto per localStorage / Firestore (senza token Telegram). */
export function stateForPersistence(state: FactoryState): FactoryState {
  return {
    ...state,
    videos: state.videos.map(withPublishedPerformance),
    connections: {
      ...state.connections,
      telegram: {
        ...state.connections.telegram,
        botToken: '',
        bots: state.connections.telegram.bots
          ? (Object.fromEntries(
              Object.entries(state.connections.telegram.bots).map(([k, b]) => [
                k,
                { ...b, botToken: '' },
              ]),
            ) as FactoryState['connections']['telegram']['bots'])
          : undefined,
      },
    },
  }
}

export function restoreFactoryState(parsed: FactoryState): FactoryState | null {
  try {
    if (!parsed?.activeBrandId) return null
    const next = normalizeState(applyLoopScopeOnce({ ...parsed, videos: parsed.videos ?? [] }))
    saveState(next)
    return next
  } catch {
    return null
  }
}

export function saveState(state: FactoryState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(stateForPersistence(state)))
  } catch {
    // ignore
  }
}

export function clearState(): void {
  localStorage.removeItem(KEY)
  LEGACY_KEYS.forEach((k) => localStorage.removeItem(k))
}

/** Applica una sola volta il perimetro pilota (Beauty Suite 1/giorno solo TikTok; altri brand in pausa). */
function applyLoopScopeOnce(state: FactoryState): FactoryState {
  try {
    if (localStorage.getItem(LOOP_SCOPE_STORAGE_KEY) === LOOP_SCOPE_VERSION) return state
    const merged = { ...DEFAULT_BRAND_SETTINGS, ...state.brandSettings }
    const brandSettings = { ...merged }
    for (const id of Object.keys(PILOT_SCOPE) as BrandId[]) {
      brandSettings[id] = {
        ...merged[id],
        dailyTarget: PILOT_SCOPE[id].dailyTarget,
        channelPrefs: { ...PILOT_SCOPE[id].channelPrefs },
      }
    }
    localStorage.setItem(LOOP_SCOPE_STORAGE_KEY, LOOP_SCOPE_VERSION)
    return {
      ...state,
      brandSettings,
      activeBrandId: PILOT_BRAND,
      activePlatformId: 'tiktok',
      socialConnections: structuredClone(DEFAULT_SOCIAL),
    }
  } catch {
    return state
  }
}

function normalizeActiveTab(state: FactoryState): FactoryState['activeTab'] {
  const t = state.activeTab as string
  if (t === 'dashboard' || t === 'copy' || t === 'beauty-suite' || t === 'manny-flow' || t === 'devology') return t
  if (t === 'brand' || t === 'agents' || t === 'messenger' || t === 'connections') return state.activeBrandId
  return 'dashboard'
}

function normalizeState(state: FactoryState): FactoryState {
  const legacy = state.activeTab as string
  const activeTab = normalizeActiveTab(state)
  const activeBrandId =
    activeTab === 'dashboard' || activeTab === 'copy' ? state.activeBrandId : (activeTab as BrandId)

  const brandView =
    state.brandView ??
    (legacy === 'archive' ? ('archive' as const) : legacy === 'settings' ? ('settings' as const) : ('overview' as const))

  const defaultsPersonal = createDefaultPersonalProfile()
  const videos = withBeautyNoShowVideo(withBeauty3dVideo(state.videos)).map((v) =>
    withPublishedPerformance(ensureTargetScore(ensurePublishPackage(v))),
  )
  const ids = new Set(videos.map((v) => v.id))
  const keep = (id: string | null | undefined) => (id && ids.has(id) ? id : null)

  const socialConnections = {
    'beauty-suite': {
      ...DEFAULT_SOCIAL['beauty-suite'],
      ...state.socialConnections?.['beauty-suite'],
    },
    'manny-flow': {
      ...DEFAULT_SOCIAL['manny-flow'],
      ...state.socialConnections?.['manny-flow'],
    },
    devology: {
      ...DEFAULT_SOCIAL.devology,
      ...state.socialConnections?.devology,
    },
  }

  return {
    ...state,
    activeTab,
    activeBrandId,
    brandView,
    activePlatformId:
      state.activePlatformId ??
      (state.activeBrandId === 'beauty-suite' ? ('tiktok' as const) : null),
    videos,
    selectedVideoId: keep(state.selectedVideoId),
    archiveVideoId: keep(state.archiveVideoId),
    brandSettings: (['beauty-suite', 'manny-flow', 'devology'] as BrandId[]).reduce(
      (acc, id) => {
        const known = new Set(VIDEO_FORMAT_OPTIONS.map((f) => f.id))
        const merged = { ...DEFAULT_BRAND_SETTINGS[id], ...state.brandSettings?.[id] }
        const storedFormats = state.brandSettings?.[id]?.allowedFormats
        const allowed = (Array.isArray(storedFormats) ? storedFormats : DEFAULT_BRAND_SETTINGS[id].allowedFormats).filter(
          (formatId) => known.has(formatId),
        )
        merged.allowedFormats = allowed.length ? allowed : [...DEFAULT_BRAND_SETTINGS[id].allowedFormats]
        if (!merged.videoFormat || !merged.allowedFormats.includes(merged.videoFormat)) {
          merged.videoFormat = merged.allowedFormats[0] ?? 'motion-2d'
        }
        if (id === 'beauty-suite') {
          if (!merged.accentOverride || LEGACY_BEAUTY_COLORS.has(merged.accentOverride)) {
            merged.accentOverride = BEAUTY_COLORS.primary
          }
          if (!merged.logoUrl) merged.logoUrl = BEAUTY_LOGO_FULL
        }
        acc[id] = merged
        return acc
      },
      {} as FactoryState['brandSettings'],
    ),
    socialConnections,
    ideaChats: state.ideaChats ?? { 'beauty-suite': [], 'manny-flow': [], devology: [] },
    messenger: {
      ...DEFAULT_MESSENGER,
      ...state.messenger,
      channel: 'telegram',
      recipientHint:
        !state.messenger?.recipientHint ||
        state.messenger.recipientHint === 'Nicola (demo)' ||
        state.messenger.recipientHint.includes('demo')
          ? DEFAULT_MESSENGER.recipientHint
          : state.messenger.recipientHint,
    },
    messengerLog: state.messengerLog ?? [],
    pendingMessengerVideoId: keep(state.pendingMessengerVideoId),
    connections: {
      ...DEFAULT_CONNECTIONS,
      ...state.connections,
      telegram: { ...DEFAULT_CONNECTIONS.telegram, ...state.connections?.telegram },
      tiktok: { ...DEFAULT_CONNECTIONS.tiktok, ...state.connections?.tiktok },
      instagram: { ...DEFAULT_CONNECTIONS.instagram, ...state.connections?.instagram },
      facebook: { ...DEFAULT_CONNECTIONS.facebook, ...state.connections?.facebook },
    },
    telegramLog: state.telegramLog ?? [],
    pendingTelegramVideoId: keep(state.pendingTelegramVideoId ?? state.pendingMessengerVideoId),
    telegramPlatformPendingId: keep(state.telegramPlatformPendingId),
    telegramTimingPendingId: keep(state.telegramTimingPendingId),
    agentFeed: Array.isArray(state.agentFeed) ? state.agentFeed : [],
    proposals: Array.isArray(state.proposals) ? state.proposals : [],
    plannedIdeas: Array.isArray(state.plannedIdeas) ? state.plannedIdeas : [],
    avatarClips: Array.isArray(state.avatarClips) ? state.avatarClips : [],
    personal: state.personal
      ? {
          ...defaultsPersonal,
          ...state.personal,
          connections: { ...defaultsPersonal.connections, ...state.personal.connections },
          metrics: { ...defaultsPersonal.metrics, ...state.personal.metrics },
          videos: state.personal.videos?.length ? state.personal.videos : defaultsPersonal.videos,
        }
      : defaultsPersonal,
  }
}
