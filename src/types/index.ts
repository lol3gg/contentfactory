export type BrandId = 'beauty-suite' | 'manny-flow' | 'devology'

export type VideoStatus = 'in_production' | 'in_review' | 'revision' | 'ready' | 'published'
export type PlatformId = 'instagram' | 'tiktok' | 'facebook'
export type PlatformStatus = 'to_publish' | 'scheduled' | 'published'

export type AgentId = 'grok-master' | 'beauty-agent' | 'manny-agent' | 'devology-agent'
export type AgentRuntimeStatus = 'idle' | 'thinking' | 'working'

/** Sidebar: dashboard globale, un brand, o Copy */
export type AppTab = 'dashboard' | 'copy' | BrandId
export type BrandView = 'overview' | 'queue' | 'archive' | 'settings'

export type VideoFormatId = 'motion-2d' | '3d' | 'motion-editorial' | 'infographic' | 'talking-head' | 'split-compare'
export type PersonalView = 'videos' | 'analytics'

export type PersonalVideoStatus = 'draft' | 'ready_manual' | 'published_manual'

export type IdeaVerdict = 'Buona idea' | 'Da rafforzare' | 'Debole'
export type MessengerChannel = 'whatsapp' | 'telegram'
export type SocialConnStatus = 'disconnected' | 'demo' | 'connected'
export type TelegramAction = 'si' | 'no' | 'ask_platform' | 'tiktok' | 'ask_timing' | 'summary' | 'cancel' | null
export type SlotMode = 'data-driven' | 'ab-exploration' | 'baseline'
export type TimingChoice = 'best' | 'now'
export type TikTokProviderMode = 'browser' | 'api'

export interface BrandConfig {
  id: BrandId
  name: string
  shortName: string
  tagline: string
  audience: string
  accent: string
  accentDark: string
  accentSoft: string
  inkOnAccent: string
  dailyTarget: number
  logoSrc?: string
  logoFallback?: string
  /** Simbolo compatto, per la sidebar. */
  logoMark?: string
}

export interface CreativeChecklist {
  editorialMotion: boolean
  noHandleBadge: boolean
  audioLeadIn: boolean
}

export interface PlatformPublishState {
  status: PlatformStatus
  datetime: string | null
  caption: string
}

export interface RevisionNote {
  id: string
  at: string
  note: string
  tags: string[]
}

export interface VideoComment {
  id: string
  author: string
  text: string
  at: string
  isB2BQuestion: boolean
}

export interface MetricPoint {
  value: number
  unit?: string
  brandAvg: number
  deltaPct: number
  label: string
}

export interface VideoAnalytics {
  views: MetricPoint
  watchTimeSec: MetricPoint
  completionRate: MetricPoint
  saves: MetricPoint
  profileCtr: MetricPoint
  shares: MetricPoint
  b2bClicks: MetricPoint
  reach?: MetricPoint
  commentCount: number
  comments: VideoComment[]
}

export interface PublishPackage {
  hashtags: string[]
  caption: string
  coverFrameSec: number
  coverLabel: string
  coverReason: string
  generatedAt: string
  demo: true
}

export interface TargetClientScore {
  score: number
  audienceLabel: string
  themes: string[]
  rationale: string
  demo: true
}

/** Pacchetto TikTok programmato per @beautysuite01 (cover + caption + hashtag). */
export interface TikTokSchedule {
  account: string
  scheduledAt: string
  caption: string
  hashtags: string[]
  coverDataUrl: string
  coverSource: 'video' | 'fallback'
  coverSec: number
  coverTitle: string
  telegramSummary: 'live' | 'demo' | 'error'
  createdAt: string
  /** Scelta orario: migliore slot oppure pubblicazione immediata */
  timing?: TimingChoice
  /** Smart Timing: perché è stato scelto lo slot (top performance / test A/B / baseline) */
  slotMode?: SlotMode
  slotReason?: string
  /** Valorizzato se la pubblicazione programmata è stata annullata prima dell'uscita */
  canceledAt?: string
  /** Preparazione formati per piattaforma (platform-formats.ts) */
  preparations?: { platform: PlatformId; format: string; renderPlan: string }[]
}

export interface VideoItem {
  id: string
  brandId: BrandId
  agentId: 'beauty-agent' | 'manny-agent' | 'devology-agent'
  title: string
  hook: string
  durationSec: number
  status: VideoStatus
  whyCreated: string
  angle: string
  problemB2B: string
  format: string
  recentNumbers: string
  checklist: CreativeChecklist
  platforms: Record<PlatformId, PlatformPublishState>
  revisions: RevisionNote[]
  analytics: VideoAnalytics
  createdAt: string
  coverLabel: string
  demo: boolean
  fromIdea?: boolean
  /** Task commissionato a Grok Bot (mai creato a mano dalla dashboard) */
  commissionedToGrok?: boolean
  fromGrok?: boolean
  publishPackage?: PublishPackage
  targetScore?: TargetClientScore
  /** File video reale servito da /public (es. /videos/xxx.mp4) */
  videoUrl?: string
  tiktokSchedule?: TikTokSchedule
  /** Metriche salvate sul video pubblicato e sincronizzate con Firebase. */
  performance?: PublishedPerformance
}

export interface ChatMessage {
  id: string
  role: 'user' | 'agent'
  content: string
  at: string
}

export interface AgentProfile {
  id: AgentId
  name: string
  role: string
  subtitle: string
  brandId?: BrandId
  accent: string
}

export interface AgentRuntime {
  id: AgentId
  status: AgentRuntimeStatus
  currentActivity: string
  lastUpdate: string
  messages: ChatMessage[]
}

export interface OutreachContact {
  id: string
  name: string
  niche: string
  channel: string
  status: 'da_contattare' | 'in_contatto' | 'interessato' | 'non_interessato'
  notes: string
  demo: true
}

/** Metriche di un video pubblicato. completionRate è una percentuale 0–100. */
export interface PublishedPerformance {
  views: number
  completionRate: number
  shares: number
  followersGained: number
  likes?: number
}

export interface AgentFeedEntry {
  id: string
  at: string
  from: string
  to?: string
  brandId?: BrandId
  text: string
  kind: 'status' | 'proposal' | 'chat'
}

export interface ProposalChange {
  field: string
  to: string
  why: string
}

export interface AnalyticsProposal {
  id: string
  brandId: BrandId
  videoId: string
  videoTitle: string
  at: string
  status: 'proposed'
  audience: string
  summary: string
  changes: ProposalChange[]
  source: 'rules' | 'llm'
}

export interface PlannedIdea {
  id: string
  brandId: BrandId
  title: string
  note?: string
  scheduledFor: string
  status: 'queued' | 'published'
}

export interface AvatarClip {
  id: string
  brandId: BrandId
  title: string
  durationSec: number
  outputUrl: string
  voiceUrl?: string
  createdAt: string
  transition: 'crossfade'
}

export interface AnalyticsAgentState {
  status: 'idle' | 'ok' | 'degraded' | 'error'
  lastRun: string | null
  summary: string
}

export interface BrandEditableSettings {
  dailyTarget: number
  preferredWindows: string
  channelPrefs: Record<PlatformId, boolean>
  autoPublishAtBestTime: boolean
  generationTime?: string
  /** Formato video attivo per il brand */
  videoFormat: VideoFormatId
  allowedFormats: VideoFormatId[]
  /** Identità visiva (solo sezione brand) */
  accentOverride?: string
  fontFamily?: string
  logoUrl?: string
  /** Legacy — non mostrato in UI */
  toneNotes?: string
  targetNotes?: string
}

export interface SocialConnection {
  platform: PlatformId
  status: SocialConnStatus
  accountLabel: string
  lastSync: string | null
  /** Placeholder for real OAuth / tokens — never committed as secrets */
  apiKeyHint: string
}

export interface BestTimeSlot {
  /** Smart Timing (solo TikTok Beauty Suite): origine dello slot e campioni reali */
  mode?: SlotMode
  samples?: number
  platform: PlatformId
  label: string
  window: string
  score: number
  reason: string
  demo: true
}

export interface IdeaEvaluation {
  verdict: IdeaVerdict
  rationale: string
  suggestedHook: string
  angle: string
  problemB2B: string
}

export interface IdeaChatMessage {
  id: string
  role: 'user' | 'agent'
  content: string
  at: string
  evaluation?: IdeaEvaluation
  /** true quando Nicola ha messo l'idea in produzione con Grok Bot */
  commissioned?: boolean
}

export interface MessengerConfig {
  channel: MessengerChannel
  enabled: boolean
  sendTime: string
  webhookUrl: string
  botTokenHint: string
  recipientHint: string
}

export interface MessengerLogEntry {
  id: string
  at: string
  videoId: string
  brandId: BrandId
  direction: 'outbound' | 'inbound'
  text: string
  action?: 'accetto' | 'rifiuta' | 'si' | 'no' | null
}

export interface TelegramLogEntry {
  id: string
  at: string
  videoId: string
  brandId: BrandId
  direction: 'outbound' | 'inbound'
  text: string
  action?: TelegramAction
  mode: 'live' | 'demo'
}

/** Bot Telegram dedicato a un brand aziendale */
export interface TelegramBrandBot {
  brandId: BrandId
  username: string
  botToken: string
  status: SocialConnStatus
  fromEnv: boolean
}

export interface TelegramConnection {
  /** Legacy single-token (preferire bots[brandId]) */
  botToken: string
  chatId: string
  sendTime: string
  status: SocialConnStatus
  guideDone: boolean
  /** Un bot ufficiale per brand, tipicamente da .env.local */
  bots?: Record<BrandId, TelegramBrandBot>
}

export interface TikTokConnection {
  provider: TikTokProviderMode
  browserSessionHint: string
  clientKey: string
  clientSecret: string
  status: SocialConnStatus
  lastUploadAt: string | null
}

export interface MetaInstagramConnection {
  appId: string
  appSecret: string
  igBusinessAccountId: string
  pageId: string
  status: SocialConnStatus
}

export interface MetaFacebookConnection {
  pageId: string
  pageAccessToken: string
  status: SocialConnStatus
}

export interface ConnectionsConfig {
  telegram: TelegramConnection
  tiktok: TikTokConnection
  instagram: MetaInstagramConnection
  facebook: MetaFacebookConnection
}

export interface TikTokUploadResult {
  ok: boolean
  provider: TikTokProviderMode
  message: string
  caption: string
  hashtags: string[]
  coverLabel: string
  demo: boolean
  steps?: string[]
}

export interface WeekdayScore {
  day: string
  score: number
  reason: string
  demo: true
}

export interface FrequencyPlan {
  recommended: 1 | 2
  reason: string
  demo: true
}

export interface OptimizationPlan {
  topSlots: Record<PlatformId, BestTimeSlot>
  weekdays: WeekdayScore[]
  frequency: FrequencyPlan
  nextImprove: string
  allSlots: BestTimeSlot[]
}

export interface BrandHealth {
  brandId: BrandId
  inProduction: number
  inQueue: number
  published: number
  avgTargetScore: number
  goingWell: string[]
  notWell: string[]
  errors: string[]
  improvements: string[]
  coverageNote: string
  demo: true
}

export interface DailySummary {
  brandId: BrandId
  date: string
  videoId: string | null
  videoTitle: string
  publishedToday: number
  viewsToday: number
  viewsYesterday: number
  deltaPct: number
  bestTomorrow: Record<PlatformId, string>
  frequency: FrequencyPlan
  nextImprove: string
  telegramPreview: string
  demo: true
}

export interface PlatformAnalytics {
  platform: PlatformId
  avgViews: number
  avgWatchTimeSec: number
  engagementRate: number
  followerGrowth: number
  likes: number
  comments: number
  shares: number
  topVideos: { id: string; title: string; views: number }[]
  demo: true
}

export interface BrandAnalyticsRollup {
  brandId: BrandId
  byPlatform: Record<PlatformId, PlatformAnalytics>
  demo: true
}

/** Video parlati personali di Nicola — mai mischiati con i brand aziendali */
export interface PersonalSpokenVideo {
  id: string
  title: string
  topicNote: string
  durationSec: number
  status: PersonalVideoStatus
  platforms: Record<PlatformId, PlatformPublishState>
  createdAt: string
  recordedAt: string | null
  demo: boolean
}

export interface PersonalPlatformMetrics {
  platform: PlatformId
  views: number
  reach: number
  comments: number
  followers: number
  followerGrowth: number
  followerGrowthPct: number
  lastSync: string
  demo: true
}

export interface PersonalProfileState {
  displayName: string
  handleHints: Record<PlatformId, string>
  connections: Record<PlatformId, SocialConnection>
  videos: PersonalSpokenVideo[]
  metrics: Record<PlatformId, PersonalPlatformMetrics>
  selectedVideoId: string | null
  view: PersonalView
}

export interface FactoryState {
  activeBrandId: BrandId
  /** Piattaforma selezionata nella hub Brand → Piattaforma (null = solo brand) */
  activePlatformId: PlatformId | null
  activeTab: AppTab
  brandView: BrandView
  selectedAgentId: AgentId
  selectedVideoId: string | null
  archiveVideoId: string | null
  videos: VideoItem[]
  agents: Record<AgentId, AgentRuntime>
  outreach: OutreachContact[]
  brandSettings: Record<BrandId, BrandEditableSettings>
  socialConnections: Record<BrandId, Record<PlatformId, SocialConnection>>
  ideaChats: Record<BrandId, IdeaChatMessage[]>
  messenger: MessengerConfig
  messengerLog: MessengerLogEntry[]
  pendingMessengerVideoId: string | null
  connections: ConnectionsConfig
  telegramLog: TelegramLogEntry[]
  pendingTelegramVideoId: string | null
  /** Video accettato (Sì) in attesa della scelta piattaforma "Dove vuoi pubblicare?" */
  telegramPlatformPendingId?: string | null
  /** TikTok scelto: in attesa della scelta orario (migliore / ora) */
  telegramTimingPendingId?: string | null
  personal: PersonalProfileState
  agentFeed?: AgentFeedEntry[]
  proposals?: AnalyticsProposal[]
  plannedIdeas?: PlannedIdea[]
  avatarClips?: AvatarClip[]
  analyticsAgent?: AnalyticsAgentState
}
