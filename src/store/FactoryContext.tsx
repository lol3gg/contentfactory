import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { createInitialAgentRuntimes } from '../data/agents'
import {
  DEFAULT_BRAND_SETTINGS,
  DEFAULT_CONNECTIONS,
  DEFAULT_MESSENGER,
  DEFAULT_SOCIAL,
} from '../data/brand-defaults'
import { DEMO_OUTREACH, DEMO_VIDEOS } from '../data/demo'
import { BRANDS } from '../data/brands'
import { BEAUTY_TIKTOK_ACCOUNT, isBrandPaused, PILOT_BRAND } from '../data/loop-scope'
import { withBeauty3dVideo } from '../data/beauty-3d-video'
import { generateCoverFrame } from '../lib/cover-frame'
import { buildTikTokPackage } from '../lib/tiktok-package'
import { preparePlatforms } from '../lib/platform-formats'
import { createDefaultPersonalProfile } from '../data/personal-demo'
import { sendAgentMessage } from '../lib/agents-api'
import {
  computeBestTimes,
  isCancelablePublication,
  recommendSmartSlot,
  recordSlotChoice,
  releaseSlotChoice,
  topSlotPerPlatform,
  updateBestTimeFromStats,
} from '../lib/best-times'
import { evaluateIdea } from '../lib/idea-eval'
import { uid } from '../lib/format'
import { ensurePublishPackage } from '../lib/publish-pack'
import { publishApprovedVideo, syncStatsDemo } from '../lib/social-api'
import { firebaseConfigured } from '../lib/firebase'
import {
  loadFactoryStateFromCloud,
  pushFactoryStateToCloud,
  subscribeFactoryStateFromCloud,
} from '../lib/cloud-sync'
import { clearState, loadState, saveState } from '../lib/storage'
import {
  formatScheduleIt,
  answerTelegramCallback,
  fetchTelegramUpdates,
  parseTelegramReply,
  sendTelegramCancelConfirm,
  sendTelegramDailyConfirm,
  sendTelegramPlatformPrompt,
  sendTelegramTimingPrompt,
  sendTelegramScheduleSummary,
  testBrandTelegramBot,
} from '../lib/telegram-api'
import { refreshTelegramServerStatus } from '../lib/telegram-client'
import { getAllTelegramBrandBots, getTelegramChatId, telegramEnvReady } from '../lib/telegram-env'
import { uploadTikTok } from '../lib/tiktok-uploader'
import { handleQueueCallback, useQueueRecommendationAt } from '../lib/video-queue'
import { ensureTargetScore } from '../lib/target-score'
import { createGrokTask, type NewVideoInput } from '../lib/video-factory'
import { nextSlotDate } from '../lib/best-times'
import type {
  AgentId,
  AppTab,
  BrandEditableSettings,
  BrandId,
  BrandView,
  ConnectionsConfig,
  CreativeChecklist,
  FactoryState,
  MessengerConfig,
  PersonalSpokenVideo,
  PersonalVideoStatus,
  PersonalView,
  PlatformId,
  PlatformStatus,
  SocialConnStatus,
  TikTokSchedule,
  TimingChoice,
  TikTokUploadResult,
} from '../types'

export interface PersonalVideoInput {
  title: string
  topicNote: string
  durationSec?: number
}

function cloudSyncErrorHint(err: unknown): string {
  const code = (err as { code?: string })?.code
  if (code === 'PERMISSION_DENIED') {
    return 'Regole RTDB non pubblicate: apri la console Firebase e applica database.rules.json (workspaces).'
  }
  if (typeof code === 'string' && code) return code
  return 'Connessione Firebase non riuscita.'
}

interface FactoryContextValue {
  state: FactoryState
  cloudSync: CloudSyncStatus
  cloudSyncHint: string
  brandVideos: FactoryState['videos']
  setActiveBrand: (id: BrandId) => void
  setActivePlatform: (id: PlatformId | null) => void
  setActiveTab: (t: AppTab) => void
  setBrandView: (v: BrandView) => void
  setSelectedAgent: (id: AgentId) => void
  setSelectedVideoId: (id: string | null) => void
  setArchiveVideoId: (id: string | null) => void
  approveVideo: (id: string) => void
  requestRevision: (id: string, note: string, tags: string[]) => void
  setPlatformStatus: (videoId: string, platform: PlatformId, status: PlatformStatus) => void
  toggleChecklist: (videoId: string, key: keyof CreativeChecklist) => void
  sendMessage: (agentId: AgentId, content: string) => Promise<void>
  /** Solo interno / Grok — nessuna UI di creazione manuale */
  enqueueFromGrok: (input: NewVideoInput) => string
  updateBrandSettings: (brandId: BrandId, patch: Partial<BrandEditableSettings>) => void
  setSocialStatus: (brandId: BrandId, platform: PlatformId, status: SocialConnStatus, label?: string) => void
  autoPublishVideo: (videoId: string) => Promise<string>
  syncBrandStats: (brandId: BrandId) => Promise<string>
  submitIdea: (brandId: BrandId, idea: string) => void
  commissionIdeaToGrok: (brandId: BrandId, messageId: string) => string | null
  updateMessenger: (patch: Partial<MessengerConfig>) => void
  simulateMessengerSend: (videoId?: string, brandId?: BrandId) => void
  messengerReply: (action: 'accetto' | 'rifiuta' | 'si' | 'no', note?: string) => void
  updateConnections: (patch: Partial<ConnectionsConfig> | ((c: ConnectionsConfig) => ConnectionsConfig)) => void
  sendTelegramDaily: (videoId?: string) => Promise<string>
  telegramReply: (action: 'si' | 'no', note?: string, videoId?: string) => Promise<string>
  telegramChoosePlatform: (platform: PlatformId, videoId?: string) => Promise<string>
  telegramChooseTiming: (timing: TimingChoice, videoId?: string) => Promise<string>
  telegramCancelPublish: (videoId?: string) => Promise<string>
  testTelegramBrand: (brandId: BrandId) => Promise<string>
  runTikTokUpload: (videoId: string) => Promise<TikTokUploadResult>
  setPersonalView: (view: PersonalView) => void
  setPersonalVideoId: (id: string | null) => void
  createPersonalVideo: (input: PersonalVideoInput) => string
  updatePersonalVideoStatus: (id: string, status: PersonalVideoStatus) => void
  setPersonalPlatformStatus: (videoId: string, platform: PlatformId, status: PlatformStatus) => void
  setPersonalSocialStatus: (platform: PlatformId, status: SocialConnStatus, label?: string) => void
  syncPersonalStats: () => Promise<string>
  resetDemo: () => void
}

const FactoryContext = createContext<FactoryContextValue | null>(null)

function firstVideoForBrand(brandId: BrandId, videos: FactoryState['videos']) {
  const order = { in_production: 0, in_review: 1, revision: 2, ready: 3, published: 4 }
  return [...videos]
    .filter((v) => v.brandId === brandId)
    .sort((a, b) => order[a.status] - order[b.status])[0]?.id ?? null
}

function enrichVideos(videos: FactoryState['videos']) {
  return videos.map((v) => ensureTargetScore(ensurePublishPackage(v)))
}

function createInitialState(): FactoryState {
  const brandId: BrandId = PILOT_BRAND
  const videos = enrichVideos(withBeauty3dVideo(DEMO_VIDEOS))
  return {
    activeBrandId: brandId,
    activePlatformId: 'tiktok',
    activeTab: 'dashboard',
    brandView: 'overview',
    selectedAgentId: 'grok-master',
    selectedVideoId: firstVideoForBrand(brandId, videos),
    archiveVideoId: videos.find((v) => v.brandId === brandId && v.status === 'published')?.id ?? null,
    videos,
    agents: createInitialAgentRuntimes(),
    outreach: DEMO_OUTREACH,
    brandSettings: structuredClone(DEFAULT_BRAND_SETTINGS),
    socialConnections: structuredClone(DEFAULT_SOCIAL),
    ideaChats: { 'beauty-suite': [], 'manny-flow': [], devology: [] },
    messenger: { ...DEFAULT_MESSENGER },
    messengerLog: [],
    pendingMessengerVideoId: null,
    connections: {
      ...structuredClone(DEFAULT_CONNECTIONS),
      telegram: {
        ...DEFAULT_CONNECTIONS.telegram,
        chatId: getTelegramChatId() || DEFAULT_CONNECTIONS.telegram.chatId,
        bots: getAllTelegramBrandBots(),
        status: telegramEnvReady() ? 'connected' : 'demo',
        botToken: '',
      },
    },
    telegramLog: [],
    pendingTelegramVideoId: null,
    telegramPlatformPendingId: null,
    telegramTimingPendingId: null,
    personal: createDefaultPersonalProfile(),
  }
}

function withTelegramFromEnv(base: FactoryState): FactoryState {
  const bots = getAllTelegramBrandBots()
  const chatId = getTelegramChatId() || base.connections.telegram.chatId
  return {
    ...base,
    connections: {
      ...base.connections,
      telegram: {
        ...base.connections.telegram,
        chatId,
        bots,
        status: telegramEnvReady() ? 'connected' : base.connections.telegram.status,
        botToken: '',
      },
    },
  }
}

export type CloudSyncStatus = 'off' | 'loading' | 'live' | 'error'

export function FactoryProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<FactoryState>(() =>
    withTelegramFromEnv(loadState() ?? createInitialState()),
  )
  const [cloudSync, setCloudSync] = useState<CloudSyncStatus>(() =>
    firebaseConfigured() ? 'loading' : 'off',
  )
  const [cloudSyncHint, setCloudSyncHint] = useState('')
  const skipCloudPush = useRef(true)
  const cloudSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    let unsub: ReturnType<typeof subscribeFactoryStateFromCloud> = null

    const boot = async () => {
      await refreshTelegramServerStatus()
      if (!firebaseConfigured()) {
        setCloudSync('off')
        skipCloudPush.current = false
        return
      }

      setCloudSync('loading')
      try {
        const remote = await loadFactoryStateFromCloud()
        const local = loadState()
        if (remote) {
          setState(withTelegramFromEnv(remote))
        } else if (local) {
          await pushFactoryStateToCloud(local)
        } else {
          await pushFactoryStateToCloud(createInitialState())
        }
        setCloudSync('live')

        unsub = subscribeFactoryStateFromCloud(
          (next) => {
            if (!next) return
            setState(withTelegramFromEnv(next))
          },
          (err) => {
            setCloudSyncHint(cloudSyncErrorHint(err))
            setCloudSync('error')
          },
        )
      } catch (err) {
        setCloudSyncHint(cloudSyncErrorHint(err))
        setCloudSync('error')
      } finally {
        skipCloudPush.current = false
      }
    }

    void boot()
    return () => unsub?.()
  }, [])

  useEffect(() => {
    saveState(state)
    if (!firebaseConfigured() || skipCloudPush.current) return
    if (cloudSaveTimer.current) clearTimeout(cloudSaveTimer.current)
    cloudSaveTimer.current = setTimeout(() => {
      void pushFactoryStateToCloud(state)
        .then(() => setCloudSync((s) => (s === 'error' ? 'error' : 'live')))
        .catch(() => setCloudSync('error'))
    }, 900)
    return () => {
      if (cloudSaveTimer.current) clearTimeout(cloudSaveTimer.current)
    }
  }, [state])

  const brandVideos = useMemo(
    () => state.videos.filter((v) => v.brandId === state.activeBrandId),
    [state.videos, state.activeBrandId],
  )

  const setActiveBrand = useCallback((activeBrandId: BrandId) => {
    setState((s) => {
      const videos = s.videos.filter((v) => v.brandId === activeBrandId)
      const order = { in_production: 0, in_review: 1, revision: 2, ready: 3, published: 4 }
      const sorted = [...videos].sort((a, b) => order[a.status] - order[b.status])
      const archive = videos.find((v) => v.status === 'published' || v.status === 'ready') ?? sorted[0]
      const prefs = s.brandSettings[activeBrandId]?.channelPrefs
      const activePlatformId: PlatformId | null =
        activeBrandId === 'beauty-suite' && prefs?.tiktok
          ? 'tiktok'
          : prefs?.tiktok
            ? 'tiktok'
            : prefs?.instagram
              ? 'instagram'
              : prefs?.facebook
                ? 'facebook'
                : null
      return {
        ...s,
        activeBrandId,
        activePlatformId,
        activeTab: activeBrandId,
        brandView: 'overview',
        selectedVideoId: sorted[0]?.id ?? null,
        archiveVideoId: archive?.id ?? null,
      }
    })
  }, [])

  const setActivePlatform = useCallback((activePlatformId: PlatformId | null) => {
    setState((s) => ({ ...s, activePlatformId, activeTab: s.activeBrandId, brandView: 'overview' }))
  }, [])

  const setActiveTab = useCallback((activeTab: AppTab) => {
    setState((s) => ({
      ...s,
      activeTab,
      ...(activeTab !== 'dashboard' ? { activeBrandId: activeTab } : {}),
    }))
  }, [])

  const setBrandView = useCallback((brandView: BrandView) => {
    setState((s) => ({ ...s, brandView, activeTab: s.activeBrandId }))
  }, [])

  const setSelectedAgent = useCallback((selectedAgentId: AgentId) => {
    setState((s) => ({ ...s, selectedAgentId }))
  }, [])

  const setSelectedVideoId = useCallback((selectedVideoId: string | null) => {
    setState((s) => ({ ...s, selectedVideoId }))
  }, [])

  const setArchiveVideoId = useCallback((archiveVideoId: string | null) => {
    setState((s) => ({ ...s, archiveVideoId }))
  }, [])

  const approveVideo = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      videos: s.videos.map((v) => (v.id === id ? { ...v, status: 'ready' as const } : v)),
    }))
  }, [])

  const requestRevision = useCallback((id: string, note: string, tags: string[]) => {
    setState((s) => ({
      ...s,
      videos: s.videos.map((v) =>
        v.id === id
          ? {
              ...v,
              status: 'revision' as const,
              revisions: [{ id: uid('rev'), at: new Date().toISOString(), note, tags }, ...v.revisions],
            }
          : v,
      ),
    }))
  }, [])

  const setPlatformStatus = useCallback(
    (videoId: string, platform: PlatformId, status: PlatformStatus) => {
      setState((s) => ({
        ...s,
        videos: s.videos.map((v) => {
          if (v.id !== videoId) return v
          const datetime =
            status === 'to_publish' ? null : v.platforms[platform].datetime ?? new Date().toISOString()
          const nextPlatforms = {
            ...v.platforms,
            [platform]: { ...v.platforms[platform], status, datetime },
          }
          const allPublished = Object.values(nextPlatforms).every((p) => p.status === 'published')
          return {
            ...v,
            platforms: nextPlatforms,
            status: allPublished ? 'published' : v.status === 'published' ? 'ready' : v.status,
          }
        }),
      }))
    },
    [],
  )

  const toggleChecklist = useCallback((videoId: string, key: keyof CreativeChecklist) => {
    setState((s) => ({
      ...s,
      videos: s.videos.map((v) =>
        v.id === videoId ? { ...v, checklist: { ...v.checklist, [key]: !v.checklist[key] } } : v,
      ),
    }))
  }, [])

  const sendMessage = useCallback(async (agentId: AgentId, content: string) => {
    const trimmed = content.trim()
    if (!trimmed) return
    const userMsg = { id: uid('msg'), role: 'user' as const, content: trimmed, at: new Date().toISOString() }
    setState((s) => ({
      ...s,
      agents: {
        ...s.agents,
        [agentId]: {
          ...s.agents[agentId],
          status: 'thinking',
          currentActivity: 'Sta elaborando la tua direttiva…',
          lastUpdate: new Date().toISOString(),
          messages: [...s.agents[agentId].messages, userMsg],
        },
      },
    }))
    try {
      const { reply, activity } = await sendAgentMessage(agentId, trimmed)
      setState((s) => ({
        ...s,
        agents: {
          ...s.agents,
          [agentId]: {
            ...s.agents[agentId],
            status: 'working',
            currentActivity: activity,
            lastUpdate: new Date().toISOString(),
            messages: [
              ...s.agents[agentId].messages,
              { id: uid('msg'), role: 'agent', content: reply, at: new Date().toISOString() },
            ],
          },
        },
      }))
      window.setTimeout(() => {
        setState((s) => ({
          ...s,
          agents: {
            ...s.agents,
            [agentId]: {
              ...s.agents[agentId],
              status: 'idle',
              currentActivity: 'In ascolto — pronto per la prossima direttiva',
              lastUpdate: new Date().toISOString(),
            },
          },
        }))
      }, 3500)
    } catch {
      setState((s) => ({
        ...s,
        agents: {
          ...s.agents,
          [agentId]: {
            ...s.agents[agentId],
            status: 'idle',
            currentActivity: 'Errore simulato — riprova',
            lastUpdate: new Date().toISOString(),
          },
        },
      }))
    }
  }, [])

  const enqueueFromGrok = useCallback((input: NewVideoInput) => {
    const video = createGrokTask({ ...input, fromIdea: true })
    setState((s) => ({
      ...s,
      videos: [video, ...s.videos],
      selectedVideoId: video.id,
      activeBrandId: input.brandId,
      brandView: 'queue',
      activeTab: input.brandId,
    }))
    return video.id
  }, [])

  const updateBrandSettings = useCallback((brandId: BrandId, patch: Partial<BrandEditableSettings>) => {
    setState((s) => ({
      ...s,
      brandSettings: {
        ...s.brandSettings,
        [brandId]: { ...s.brandSettings[brandId], ...patch },
      },
    }))
  }, [])

  const setSocialStatus = useCallback(
    (brandId: BrandId, platform: PlatformId, status: SocialConnStatus, label?: string) => {
      setState((s) => ({
        ...s,
        socialConnections: {
          ...s.socialConnections,
          [brandId]: {
            ...s.socialConnections[brandId],
            [platform]: {
              ...s.socialConnections[brandId][platform],
              status,
              accountLabel: label ?? s.socialConnections[brandId][platform].accountLabel,
              lastSync: status === 'disconnected' ? null : new Date().toISOString(),
            },
          },
        },
      }))
    },
    [],
  )

  const autoPublishVideo = useCallback(async (videoId: string) => {
    const video = state.videos.find((v) => v.id === videoId)
    if (!video) return 'Video non trovato'
    const slots = topSlotPerPlatform(computeBestTimes(video.brandId, state.videos))
    const platforms = (Object.keys(slots) as PlatformId[]).filter(
      (p) => state.brandSettings[video.brandId].channelPrefs[p],
    )
    const results = await publishApprovedVideo(
      video,
      platforms,
      {
        instagram: slots.instagram.window,
        tiktok: slots.tiktok.window,
        facebook: slots.facebook.window,
      },
      state.socialConnections[video.brandId],
    )
    setState((s) => ({
      ...s,
      videos: s.videos.map((v) => {
        if (v.id !== videoId) return v
        const platformsNext = { ...v.platforms }
        for (const r of results) {
          if (r.ok) {
            platformsNext[r.platform] = {
              ...platformsNext[r.platform],
              status: 'scheduled',
              datetime: r.scheduledAt,
            }
          }
        }
        return { ...v, status: 'ready', platforms: platformsNext }
      }),
    }))
    return results.map((r) => r.message).join(' · ')
  }, [state.videos, state.brandSettings, state.socialConnections])

  const syncBrandStats = useCallback(async (brandId: BrandId) => {
    const res = await syncStatsDemo(brandId)
    setState((s) => ({
      ...s,
      socialConnections: {
        ...s.socialConnections,
        [brandId]: Object.fromEntries(
          (Object.keys(s.socialConnections[brandId]) as PlatformId[]).map((p) => [
            p,
            { ...s.socialConnections[brandId][p], lastSync: res.syncedAt },
          ]),
        ) as FactoryState['socialConnections'][BrandId],
      },
    }))
    return res.message
  }, [])

  const submitIdea = useCallback((brandId: BrandId, idea: string) => {
    const trimmed = idea.trim()
    if (!trimmed) return
    const evaluation = evaluateIdea(brandId, trimmed)
    const at = new Date().toISOString()
    setState((s) => ({
      ...s,
      ideaChats: {
        ...s.ideaChats,
        [brandId]: [
          ...s.ideaChats[brandId],
          { id: uid('idea'), role: 'user', content: trimmed, at },
          {
            id: uid('idea'),
            role: 'agent',
            content: `${evaluation.verdict}\n\n${evaluation.rationale}\n\nHook 2s proposto: “${evaluation.suggestedHook}”`,
            at: new Date().toISOString(),
            evaluation,
          },
        ],
      },
    }))
  }, [])

  const commissionIdeaToGrok = useCallback(
    (brandId: BrandId, messageId: string) => {
      const msg = state.ideaChats[brandId].find((m) => m.id === messageId)
      if (!msg?.evaluation || msg.evaluation.verdict === 'Debole' || msg.commissioned) return null
      const video = createGrokTask({
        brandId,
        title: msg.evaluation.suggestedHook.slice(0, 60),
        hook: msg.evaluation.suggestedHook,
        problemB2B: msg.evaluation.problemB2B,
        whyCreated: `Commissionato a Grok Bot dalla chat idee · valutazione “${msg.evaluation.verdict}”. ${msg.evaluation.rationale}`,
        angle: msg.evaluation.angle,
        fromIdea: true,
        durationSec: 32,
      })
      setState((s) => ({
        ...s,
        videos: [ensureTargetScore(ensurePublishPackage(video)), ...s.videos],
        selectedVideoId: video.id,
        ideaChats: {
          ...s.ideaChats,
          [brandId]: s.ideaChats[brandId].map((m) => (m.id === messageId ? { ...m, commissioned: true } : m)),
        },
      }))
      return video.id
    },
    [state.ideaChats],
  )

  const updateMessenger = useCallback((patch: Partial<MessengerConfig>) => {
    setState((s) => ({ ...s, messenger: { ...s.messenger, ...patch } }))
  }, [])

  const updateConnections = useCallback(
    (patch: Partial<ConnectionsConfig> | ((c: ConnectionsConfig) => ConnectionsConfig)) => {
      setState((s) => ({
        ...s,
        connections: typeof patch === 'function' ? patch(s.connections) : { ...s.connections, ...patch },
      }))
    },
    [],
  )

  const simulateMessengerSend = useCallback((videoId?: string, brandIdArg?: BrandId) => {
    setState((s) => {
      const brandId = brandIdArg ?? s.activeBrandId
      const candidates = s.videos.filter(
        (v) => v.brandId === brandId && (v.status === 'in_review' || v.status === 'ready'),
      )
      const video = s.videos.find((v) => v.id === videoId) ?? candidates[0]
      if (!video) return s
      const text = `[TELEGRAM · ${s.connections.telegram.sendTime}] Ti va bene questo video per oggi?\n\n«${video.title}»\n\nRispondi SÌ o NO.`
      return {
        ...s,
        pendingMessengerVideoId: video.id,
        pendingTelegramVideoId: video.id,
        messengerLog: [
          {
            id: uid('msglog'),
            at: new Date().toISOString(),
            videoId: video.id,
            brandId,
            direction: 'outbound',
            text,
            action: null,
          },
          ...s.messengerLog,
        ],
      }
    })
  }, [])

  const messengerReply = useCallback(
    (action: 'accetto' | 'rifiuta' | 'si' | 'no', note?: string, videoIdArg?: string) => {
      setState((s) => {
        const videoId = videoIdArg ?? s.pendingTelegramVideoId ?? s.pendingMessengerVideoId
        if (!videoId) return s
        const video = s.videos.find((v) => v.id === videoId)
        if (!video) return s
        const approve = action === 'accetto' || action === 'si'
        const mapped = approve ? ('si' as const) : ('no' as const)

        let videos = s.videos
        if (approve) {
          const enriched = ensureTargetScore(ensurePublishPackage(video))
          const bt = topSlotPerPlatform(computeBestTimes(video.brandId, s.videos))
          // Programma solo i canali autorizzati in Parametri (pilota: Beauty Suite = solo TikTok)
          const prefs = s.brandSettings[video.brandId]?.channelPrefs
          const sched = (p: PlatformId) =>
            prefs?.[p]
              ? {
                  ...enriched.platforms[p],
                  status: 'scheduled' as const,
                  datetime: nextSlotDate(bt[p].window),
                  caption: enriched.publishPackage?.caption ?? '',
                }
              : { ...enriched.platforms[p], status: 'to_publish' as const, datetime: null }
          videos = s.videos.map((v) =>
            v.id === videoId
              ? {
                  ...enriched,
                  status: 'ready' as const,
                  platforms: {
                    instagram: sched('instagram'),
                    tiktok: sched('tiktok'),
                    facebook: sched('facebook'),
                  },
                }
              : v,
          )
        } else {
          videos = s.videos.map((v) =>
            v.id === videoId
              ? {
                  ...v,
                  status: 'revision' as const,
                  revisions: [
                    {
                      id: uid('rev'),
                      at: new Date().toISOString(),
                      note: note?.trim() || 'NO via Telegram — rifacimento richiesto',
                      tags: ['Telegram'],
                    },
                    ...v.revisions,
                  ],
                }
              : v,
          )
        }

        const inboundText = approve ? 'SÌ' : `NO${note ? ` — ${note}` : ''}`
        return {
          ...s,
          videos,
          pendingMessengerVideoId: null,
          pendingTelegramVideoId: null,
          messengerLog: [
            {
              id: uid('msglog'),
              at: new Date().toISOString(),
              videoId,
              brandId: video.brandId,
              direction: 'inbound',
              text: inboundText,
              action: mapped,
            },
            ...s.messengerLog,
          ],
          telegramLog: [
            {
              id: uid('tg'),
              at: new Date().toISOString(),
              videoId,
              brandId: video.brandId,
              direction: 'inbound',
              text: inboundText,
              action: mapped,
              mode: 'demo' as const,
            },
            ...s.telegramLog,
          ],
        }
      })
    },
    [],
  )

  const sendTelegramDaily = useCallback(
    async (videoId?: string) => {
      const video =
        state.videos.find((v) => v.id === videoId) ??
        state.videos.find(
          (v) =>
            v.brandId === state.activeBrandId &&
            (v.status === 'in_review' || v.status === 'ready'),
        )
      if (!video) return 'Nessun video in coda per la conferma Telegram.'
      if (isBrandPaused(state.brandSettings[video.brandId])) {
        return BRANDS[video.brandId].name + ' è in pausa (espansione futura): nessuna conferma giornaliera. Riattivalo da Parametri.'
      }
      const enriched = ensureTargetScore(ensurePublishPackage(video))
      const bots = getAllTelegramBrandBots()
      const chatId = getTelegramChatId() || state.connections.telegram.chatId
      const res = await sendTelegramDailyConfirm(enriched)
      setState((s) => ({
        ...s,
        videos: s.videos.map((v) => (v.id === enriched.id ? enriched : v)),
        pendingTelegramVideoId: enriched.id,
        pendingMessengerVideoId: enriched.id,
        connections: {
          ...s.connections,
          telegram: {
            ...s.connections.telegram,
            chatId: chatId || s.connections.telegram.chatId,
            bots,
            status: telegramEnvReady() ? 'connected' : s.connections.telegram.status,
            botToken: '',
          },
        },
        telegramLog: [res.entry, ...s.telegramLog],
        messengerLog: [
          {
            id: uid('msglog'),
            at: res.entry.at,
            videoId: enriched.id,
            brandId: enriched.brandId,
            direction: 'outbound',
            text: res.entry.text,
            action: null,
          },
          ...s.messengerLog,
        ],
      }))
      return res.message
    },
    [state.activeBrandId, state.videos, state.connections.telegram.chatId],
  )

  const telegramReply = useCallback(
    async (action: 'si' | 'no', note?: string, videoIdArg?: string) => {
      const videoId = videoIdArg ?? state.pendingTelegramVideoId ?? state.pendingMessengerVideoId
      if (!videoId) return 'Nessuna conferma Telegram in attesa.'
      const target = state.videos.find((v) => v.id === videoId)
      if (target && isBrandPaused(state.brandSettings[target.brandId])) {
        return BRANDS[target.brandId].name + ' è in pausa (espansione futura): risposta ignorata, nessuna programmazione.'
      }
      if (action === 'no') {
        messengerReply('no', note, videoId)
        return 'NO registrato · video in rifacimento con il feedback di Nicola.'
      }
      // STEP 2: solo "Sì" → chiedi la piattaforma. Nessuna cover/caption/hashtag/programmazione ora.
      if (!target) return 'Video non trovato'
      const enriched = ensureTargetScore(ensurePublishPackage(target))
      const inboundAt = new Date().toISOString()
      const res = await sendTelegramPlatformPrompt(enriched)
      setState((s) => ({
        ...s,
        telegramPlatformPendingId: videoId,
        pendingTelegramVideoId: null,
        pendingMessengerVideoId: null,
        telegramLog: [
          res.entry,
          {
            id: uid('tg'),
            at: inboundAt,
            videoId,
            brandId: enriched.brandId,
            direction: 'inbound',
            text: 'SÌ',
            action: 'si',
            mode: res.mode,
          },
          ...s.telegramLog,
        ],
        messengerLog: [
          { id: uid('msglog'), at: res.entry.at, videoId, brandId: enriched.brandId, direction: 'outbound', text: res.entry.text, action: null },
          { id: uid('msglog'), at: inboundAt, videoId, brandId: enriched.brandId, direction: 'inbound', text: 'SÌ', action: 'si' },
          ...s.messengerLog,
        ],
      }))
      return 'SÌ registrato · ' + res.message
    },
    [state.pendingTelegramVideoId, state.pendingMessengerVideoId, state.videos, state.brandSettings, messengerReply],
  )

  const telegramChoosePlatform = useCallback(
    async (platform: PlatformId, videoIdArg?: string) => {
      const videoId = videoIdArg ?? state.telegramPlatformPendingId
      if (!videoId) return 'Nessuna scelta piattaforma in attesa (serve prima il Sì).'
      const video = state.videos.find((v) => v.id === videoId)
      if (!video) return 'Video non trovato'
      if (platform !== 'tiktok') {
        return (platform === 'instagram' ? 'Instagram' : 'Facebook') + ': Non connesso · In arrivo · nessuna azione (attivo solo TikTok).'
      }
      if (video.brandId !== PILOT_BRAND || isBrandPaused(state.brandSettings[video.brandId])) {
        return BRANDS[video.brandId].name + ' è in standby (0 video/giorno, espansione futura): nessuna programmazione.'
      }
      // STEP 2b: TikTok scelto → chiedi l'orario. Ancora nessuna cover/caption/hashtag.
      const rec = recommendSmartSlot()
      const bestLabel = formatScheduleIt(rec.scheduledAt)
      const res = await sendTelegramTimingPrompt(video, bestLabel, rec.modeLabel + ': ' + rec.reason)
      const at = new Date().toISOString()
      setState((s) => ({
        ...s,
        telegramTimingPendingId: videoId,
        telegramPlatformPendingId: null,
        telegramLog: [
          res.entry,
          { id: uid('tg'), at, videoId, brandId: video.brandId, direction: 'inbound', text: 'TikTok (' + BEAUTY_TIKTOK_ACCOUNT + ')', action: 'tiktok', mode: res.mode },
          ...s.telegramLog,
        ],
        messengerLog: [
          { id: uid('msglog'), at: res.entry.at, videoId, brandId: video.brandId, direction: 'outbound', text: res.entry.text, action: null },
          { id: uid('msglog'), at, videoId, brandId: video.brandId, direction: 'inbound', text: 'TikTok', action: 'si' },
          ...s.messengerLog,
        ],
      }))
      return 'TikTok scelto · ' + res.message
    },
    [state.telegramPlatformPendingId, state.videos, state.brandSettings],
  )

  const telegramChooseTiming = useCallback(
    async (timing: TimingChoice, videoIdArg?: string) => {
      const videoId = videoIdArg ?? state.telegramTimingPendingId
      if (!videoId) return 'Nessuna scelta orario in attesa (serve prima scegliere TikTok).'
      const video = state.videos.find((v) => v.id === videoId)
      if (!video) return 'Video non trovato'
      if (video.brandId !== PILOT_BRAND || isBrandPaused(state.brandSettings[video.brandId])) {
        return BRANDS[video.brandId].name + ' è in standby: nessuna programmazione.'
      }
      // STEP 3: solo ora (TikTok + orario scelti) si generano cover, caption, hashtag e formati.
      const enriched = ensureTargetScore(ensurePublishPackage(video))
      // Smart Timing: slot top per performance oppure test A/B; "Pubblica ora" non programma nulla
      const rec = timing === 'best' ? recommendSmartSlot() : null
      const scheduledAt = rec ? rec.scheduledAt : new Date().toISOString()
      const preparations = preparePlatforms(enriched, ['tiktok'])
      const pkg = buildTikTokPackage(enriched)
      const coverSec = enriched.publishPackage?.coverFrameSec ?? 3
      const cover = await generateCoverFrame({ videoUrl: enriched.videoUrl, title: enriched.title, atSec: coverSec, seed: enriched.id + '|' + enriched.title })
      const baseSchedule: TikTokSchedule = {
        account: BEAUTY_TIKTOK_ACCOUNT,
        scheduledAt,
        caption: pkg.caption,
        hashtags: pkg.hashtags,
        coverDataUrl: cover.dataUrl,
        coverSource: cover.source,
        coverSec: cover.atSec,
        coverTitle: enriched.title,
        telegramSummary: 'demo',
        createdAt: new Date().toISOString(),
        timing,
        slotMode: rec?.mode,
        slotReason: rec ? rec.modeLabel + ': ' + rec.reason : undefined,
        preparations: preparations.map((p) => ({
          platform: p.platform,
          format: p.format.ratio + ' ' + p.format.width + '×' + p.format.height,
          renderPlan: p.renderPlan,
        })),
      }
      const summary = await sendTelegramScheduleSummary(enriched, baseSchedule)
      const schedule: TikTokSchedule = { ...baseSchedule, telegramSummary: summary.ok ? summary.mode : 'error' }
      const scheduled = {
        ...enriched,
        status: 'ready' as const,
        tiktokSchedule: schedule,
        publishPackage: enriched.publishPackage
          ? { ...enriched.publishPackage, caption: pkg.caption, hashtags: pkg.hashtags, coverFrameSec: cover.atSec }
          : enriched.publishPackage,
        platforms: {
          ...enriched.platforms,
          tiktok: {
            ...enriched.platforms.tiktok,
            status: (timing === 'now' ? 'published' : 'scheduled') as 'published' | 'scheduled',
            datetime: scheduledAt,
            caption: pkg.caption,
          },
        },
      }
      const tt = await uploadTikTok(scheduled, state.connections)
      if (rec) recordSlotChoice(videoId, rec)
      const choiceAt = new Date().toISOString()
      const choiceText = timing === 'now' ? 'Pubblica ora' : "Pubblica nell'orario migliore"
      setState((s) => ({
        ...s,
        videos: s.videos.map((v) => (v.id === videoId ? scheduled : v)),
        telegramTimingPendingId: null,
        connections: {
          ...s.connections,
          tiktok: { ...s.connections.tiktok, lastUploadAt: choiceAt },
        },
        telegramLog: [
          summary.entry,
          { id: uid('tg'), at: choiceAt, videoId, brandId: video.brandId, direction: 'inbound', text: choiceText, action: 'tiktok', mode: summary.mode },
          ...s.telegramLog,
        ],
        messengerLog: [
          { id: uid('msglog'), at: summary.entry.at, videoId, brandId: video.brandId, direction: 'outbound', text: summary.entry.text, action: null },
          { id: uid('msglog'), at: choiceAt, videoId, brandId: video.brandId, direction: 'inbound', text: choiceText, action: 'si' },
          ...s.messengerLog,
        ],
      }))
      return (
        (timing === 'now' ? 'Pubblicazione immediata' : 'Programmato nell’orario migliore') +
        ' su ' + BEAUTY_TIKTOK_ACCOUNT + ' (' + scheduledAt + ') · cover 9:16 + caption + hashtag pronti · ' + summary.message + ' · ' + tt.message
      )
    },
    [state.telegramTimingPendingId, state.videos, state.brandSettings, state.connections],
  )

  const telegramCancelPublish = useCallback(
    async (videoIdArg?: string) => {
      const video = videoIdArg
        ? state.videos.find((v) => v.id === videoIdArg)
        : state.videos.find((v) => isCancelablePublication(v))
      if (!video || !video.tiktokSchedule) return 'Nessuna pubblicazione programmata da annullare.'
      if (video.tiktokSchedule.canceledAt) return 'Pubblicazione già annullata.'
      if (!isCancelablePublication(video)) {
        return 'Non più annullabile: il video è già uscito o è stato pubblicato subito.'
      }
      const canceledAt = new Date().toISOString()
      const videoId = video.id
      const res = await sendTelegramCancelConfirm(video)
      releaseSlotChoice(videoId)
      setState((s) => ({
        ...s,
        videos: s.videos.map((v) =>
          v.id !== videoId || !v.tiktokSchedule
            ? v
            : {
                ...v,
                tiktokSchedule: { ...v.tiktokSchedule, canceledAt },
                platforms: { ...v.platforms, tiktok: { ...v.platforms.tiktok, status: 'to_publish' as const, datetime: null } },
              },
        ),
        telegramLog: [
          res.entry,
          { id: uid('tg'), at: canceledAt, videoId, brandId: video.brandId, direction: 'inbound', text: 'Annulla pubblicazione', action: 'no', mode: res.mode },
          ...s.telegramLog,
        ],
        messengerLog: [
          { id: uid('msglog'), at: res.entry.at, videoId, brandId: video.brandId, direction: 'outbound', text: res.entry.text, action: null },
          { id: uid('msglog'), at: canceledAt, videoId, brandId: video.brandId, direction: 'inbound', text: 'Annulla pubblicazione', action: 'no' },
          ...s.messengerLog,
        ],
      }))
      return '🛑 Pubblicazione annullata prima dell’uscita · ' + res.message
    },
    [state.videos],
  )

  // Smart Timing: aggiorna le statistiche slot dai video realmente pubblicati (idempotente).
  useEffect(() => {
    updateBestTimeFromStats(state.videos)
  }, [state.videos])

  // Telegram reale: legge Sì/No e i bottoni piattaforma (getUpdates) solo quando c'è una risposta in attesa.
  const tgHandlers = useRef({
    reply: telegramReply,
    choose: telegramChoosePlatform,
    timing: telegramChooseTiming,
    cancel: telegramCancelPublish,
    videos: state.videos,
  })
  useEffect(() => {
    tgHandlers.current = {
      reply: telegramReply,
      choose: telegramChoosePlatform,
      timing: telegramChooseTiming,
      cancel: telegramCancelPublish,
      videos: state.videos,
    }
  })
  const tgOffset = useRef<number | undefined>(undefined)
  const tgBusy = useRef(false)
  const queueRecAt = useQueueRecommendationAt()
  const tgStage = state.telegramTimingPendingId
    ? 'timing'
    : state.telegramPlatformPendingId
      ? 'platform'
      : state.pendingTelegramVideoId
        ? 'confirm'
        : state.videos.some((v) => isCancelablePublication(v))
          ? 'cancel'
          : queueRecAt
            ? 'queue'
            : null
  const tgSinceLog = state.telegramLog.find((e) => e.direction === 'outbound' && e.brandId === PILOT_BRAND)?.at
  const tgSince = tgSinceLog && queueRecAt ? (tgSinceLog < queueRecAt ? tgSinceLog : queueRecAt) : (tgSinceLog ?? queueRecAt ?? undefined)
  useEffect(() => {
    if (!tgStage || !tgSince) return
    const bot = getAllTelegramBrandBots()[PILOT_BRAND]
    if (bot.status !== 'connected') return
    const minDate = Date.parse(tgSince) / 1000 - 3
    const timer = window.setInterval(async () => {
      if (tgBusy.current) return
      tgBusy.current = true
      try {
        const updates = await fetchTelegramUpdates(PILOT_BRAND, tgOffset.current, minDate)
        for (const u of updates) {
          tgOffset.current = u.update_id + 1
          const cq = u.callback_query
          const h = tgHandlers.current
          if (cq) {
            const d = cq.data ?? ''
            if (d.startsWith('agent:')) continue
            if (d.startsWith('cf:q:')) {
              // Coda video: ✅ approva (→ scelta piattaforma, mai pubblicazione diretta) · 🔄 altro dalla coda
              const qr = await handleQueueCallback(d, h.videos)
              await answerTelegramCallback(PILOT_BRAND, cq.id, qr.answer)
              if (qr.approveVideoId) await h.reply('si', undefined, qr.approveVideoId)
            } else if (d.startsWith('cancel_publish')) {
              await answerTelegramCallback(PILOT_BRAND, cq.id, 'Annullo la pubblicazione…')
              await h.cancel(d.split(':')[1])
            } else if (d === 'cf:si') {
              await answerTelegramCallback(PILOT_BRAND, cq.id, 'Ok, Sì registrato')
              await h.reply('si')
            } else if (d === 'cf:no') {
              await answerTelegramCallback(PILOT_BRAND, cq.id, 'No registrato: rifacimento')
              await h.reply('no', 'Rifacimento richiesto da Telegram')
            } else if (d === 'cf:tt') {
              await answerTelegramCallback(PILOT_BRAND, cq.id, 'TikTok scelto: scegli l’orario')
              await h.choose('tiktok')
            } else if (d === 'cf:best' || d === 'cf:now') {
              await answerTelegramCallback(PILOT_BRAND, cq.id, d === 'cf:now' ? 'Pubblico ora…' : 'Programmo nell’orario migliore…')
              if (tgStage === 'timing') await h.timing(d === 'cf:now' ? 'now' : 'best')
            } else if (d.startsWith('cf:na:')) {
              await answerTelegramCallback(PILOT_BRAND, cq.id, 'Non connesso', true)
            }
          } else if (u.message?.text) {
            const txt = u.message.text.trim()
            if (/^annulla/i.test(txt)) {
              await h.cancel()
            } else if (tgStage === 'timing') {
              if (/ora|adesso|subito/i.test(txt)) await h.timing('now')
              else if (/miglior/i.test(txt)) await h.timing('best')
            } else if (tgStage === 'platform') {
              if (/^tiktok/i.test(txt)) await h.choose('tiktok')
            } else if (tgStage === 'confirm') {
              const parsed = parseTelegramReply(txt)
              if (parsed) await h.reply(parsed.action, parsed.note)
            }
          }
        }
      } catch {
        // rete/Telegram non disponibile: riprova al prossimo ciclo
      } finally {
        tgBusy.current = false
      }
    }, 5000)
    return () => window.clearInterval(timer)
  }, [tgStage, tgSince])

  const testTelegramBrand = useCallback(async (brandId: BrandId) => {
    const res = await testBrandTelegramBot(brandId)
    setState((s) => ({
      ...s,
      connections: {
        ...s.connections,
        telegram: {
          ...s.connections.telegram,
          chatId: getTelegramChatId() || s.connections.telegram.chatId,
          bots: getAllTelegramBrandBots(),
          status: telegramEnvReady() ? 'connected' : s.connections.telegram.status,
        },
      },
    }))
    return res.message
  }, [])

  const runTikTokUpload = useCallback(
    async (videoId: string) => {
      const video = state.videos.find((v) => v.id === videoId)
      if (!video) {
        return {
          ok: false,
          provider: 'browser' as const,
          message: 'Video non trovato',
          caption: '',
          hashtags: [],
          coverLabel: '',
          demo: true,
        }
      }
      const res = await uploadTikTok(ensureTargetScore(ensurePublishPackage(video)), state.connections)
      setState((s) => ({
        ...s,
        connections: {
          ...s.connections,
          tiktok: { ...s.connections.tiktok, lastUploadAt: new Date().toISOString() },
        },
      }))
      return res
    },
    [state.videos, state.connections],
  )

  const setPersonalView = useCallback((view: PersonalView) => {
    setState((s) => ({ ...s, personal: { ...s.personal, view } }))
  }, [])

  const setPersonalVideoId = useCallback((id: string | null) => {
    setState((s) => ({ ...s, personal: { ...s.personal, selectedVideoId: id } }))
  }, [])

  const createPersonalVideo = useCallback((input: PersonalVideoInput) => {
    const title = input.title.trim() || 'Nuovo video parlato'
    const caption = `${title}\n\nNicola · personale\n\n#demo`
    const video: PersonalSpokenVideo = {
      id: uid('pers'),
      title,
      topicNote: input.topicNote.trim() || 'Video parlato in camera · pubblicazione manuale',
      durationSec: Math.min(90, Math.max(20, input.durationSec ?? 45)),
      status: 'draft',
      platforms: {
        instagram: { status: 'to_publish', datetime: null, caption },
        tiktok: { status: 'to_publish', datetime: null, caption },
        facebook: { status: 'to_publish', datetime: null, caption },
      },
      createdAt: new Date().toISOString(),
      recordedAt: new Date().toISOString(),
      demo: true,
    }
    setState((s) => ({
      ...s,
      personal: {
        ...s.personal,
        view: 'videos',
        videos: [video, ...s.personal.videos],
        selectedVideoId: video.id,
      },
    }))
    return video.id
  }, [])

  const updatePersonalVideoStatus = useCallback((id: string, status: PersonalVideoStatus) => {
    setState((s) => ({
      ...s,
      personal: {
        ...s.personal,
        videos: s.personal.videos.map((v) => (v.id === id ? { ...v, status } : v)),
      },
    }))
  }, [])

  const setPersonalPlatformStatus = useCallback(
    (videoId: string, platform: PlatformId, status: PlatformStatus) => {
      setState((s) => ({
        ...s,
        personal: {
          ...s.personal,
          videos: s.personal.videos.map((v) => {
            if (v.id !== videoId) return v
            const datetime =
              status === 'to_publish' ? null : v.platforms[platform].datetime ?? new Date().toISOString()
            const platforms = {
              ...v.platforms,
              [platform]: { ...v.platforms[platform], status, datetime },
            }
            const allPublished = Object.values(platforms).every((p) => p.status === 'published')
            return {
              ...v,
              platforms,
              status: allPublished ? 'published_manual' : v.status === 'draft' ? 'ready_manual' : v.status,
            }
          }),
        },
      }))
    },
    [],
  )

  const setPersonalSocialStatus = useCallback(
    (platform: PlatformId, status: SocialConnStatus, label?: string) => {
      setState((s) => ({
        ...s,
        personal: {
          ...s.personal,
          connections: {
            ...s.personal.connections,
            [platform]: {
              ...s.personal.connections[platform],
              status,
              accountLabel: label ?? s.personal.connections[platform].accountLabel,
              lastSync: status === 'disconnected' ? null : new Date().toISOString(),
            },
          },
        },
      }))
    },
    [],
  )

  const syncPersonalStats = useCallback(async () => {
    await new Promise((r) => setTimeout(r, 400))
    const now = new Date().toISOString()
    setState((s) => ({
      ...s,
      personal: {
        ...s.personal,
        metrics: {
          instagram: { ...s.personal.metrics.instagram, lastSync: now, views: s.personal.metrics.instagram.views + 12 },
          tiktok: { ...s.personal.metrics.tiktok, lastSync: now, views: s.personal.metrics.tiktok.views + 28 },
          facebook: { ...s.personal.metrics.facebook, lastSync: now, views: s.personal.metrics.facebook.views + 7 },
        },
        connections: {
          instagram: { ...s.personal.connections.instagram, lastSync: now },
          tiktok: { ...s.personal.connections.tiktok, lastSync: now },
          facebook: { ...s.personal.connections.facebook, lastSync: now },
        },
      },
    }))
    return 'Stats profilo personale aggiornate (demo · separate dai brand). [demo]'
  }, [])

  const resetDemo = useCallback(() => {
    clearState()
    setState(createInitialState())
  }, [])

  const value = useMemo(
    () => ({
      state,
      cloudSync,
      cloudSyncHint,
      brandVideos,
      setActiveBrand,
      setActivePlatform,
      setActiveTab,
      setBrandView,
      setSelectedAgent,
      setSelectedVideoId,
      setArchiveVideoId,
      approveVideo,
      requestRevision,
      setPlatformStatus,
      toggleChecklist,
      sendMessage,
      enqueueFromGrok,
      updateBrandSettings,
      setSocialStatus,
      autoPublishVideo,
      syncBrandStats,
      submitIdea,
      commissionIdeaToGrok,
      updateMessenger,
      simulateMessengerSend,
      messengerReply,
      updateConnections,
      sendTelegramDaily,
      telegramReply,
      telegramChoosePlatform,
      telegramChooseTiming,
      telegramCancelPublish,
      testTelegramBrand,
      runTikTokUpload,
      setPersonalView,
      setPersonalVideoId,
      createPersonalVideo,
      updatePersonalVideoStatus,
      setPersonalPlatformStatus,
      setPersonalSocialStatus,
      syncPersonalStats,
      resetDemo,
    }),
    [
      state,
      cloudSync,
      cloudSyncHint,
      brandVideos,
      setActiveBrand,
      setActivePlatform,
      setActiveTab,
      setBrandView,
      setSelectedAgent,
      setSelectedVideoId,
      setArchiveVideoId,
      approveVideo,
      requestRevision,
      setPlatformStatus,
      toggleChecklist,
      sendMessage,
      enqueueFromGrok,
      updateBrandSettings,
      setSocialStatus,
      autoPublishVideo,
      syncBrandStats,
      submitIdea,
      commissionIdeaToGrok,
      updateMessenger,
      simulateMessengerSend,
      messengerReply,
      updateConnections,
      sendTelegramDaily,
      telegramReply,
      telegramChoosePlatform,
      telegramChooseTiming,
      telegramCancelPublish,
      testTelegramBrand,
      runTikTokUpload,
      setPersonalView,
      setPersonalVideoId,
      createPersonalVideo,
      updatePersonalVideoStatus,
      setPersonalPlatformStatus,
      setPersonalSocialStatus,
      syncPersonalStats,
      resetDemo,
    ],
  )

  return <FactoryContext.Provider value={value}>{children}</FactoryContext.Provider>
}

export function useFactory(): FactoryContextValue {
  const ctx = useContext(FactoryContext)
  if (!ctx) throw new Error('useFactory must be used within FactoryProvider')
  return ctx
}
