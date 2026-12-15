import { DEFAULT_CHECKLIST } from '../data/brands'
import { agentIdForBrand } from './idea-eval'
import { uid } from './format'
import type { BrandId, VideoItem } from '../types'

export interface NewVideoInput {
  brandId: BrandId
  title: string
  hook: string
  problemB2B: string
  whyCreated?: string
  format?: string
  durationSec?: number
  fromIdea?: boolean
  angle?: string
}

export function emptyAnalytics() {
  const z = (label: string, unit?: string) => ({ label, value: 0, brandAvg: 0, deltaPct: 0, unit })
  return {
    views: z('Visualizzazioni'),
    watchTimeSec: z('Watch time medio', 's'),
    completionRate: z('Tasso completamento', '%'),
    saves: z('Salvataggi'),
    profileCtr: z('CTR profilo', '%'),
    shares: z('Condivisioni'),
    b2bClicks: z('Click / richieste B2B'),
    reach: z('Reach'),
    commentCount: 0,
    comments: [],
  }
}

/** Task video commissionato a Grok Bot: parte sempre "In produzione", mai creato a mano dalla dashboard. */
export function createGrokTask(input: NewVideoInput): VideoItem {
  const title = input.title.trim() || 'Task video Grok Bot'
  const hook = input.hook.trim() || title
  const duration = Math.min(35, Math.max(30, input.durationSec ?? 32))
  const caption = `${hook}\n\n#B2B #demo`

  return {
    id: uid('vid'),
    brandId: input.brandId,
    agentId: agentIdForBrand(input.brandId),
    title,
    hook,
    durationSec: duration,
    status: 'in_production',
    whyCreated:
      input.whyCreated?.trim() ||
      `Task commissionato a Grok Bot dall’idea di Nicola · angolo B2B per ${input.brandId}. [demo]`,
    angle: input.angle ?? 'Pain → Fix',
    problemB2B: input.problemB2B.trim() || 'Problema operativo B2B da chiarire',
    format: input.format?.trim() || 'Infografica 9:16 · tipografia cinetica su griglia',
    recentNumbers: 'In produzione da Grok Bot: ancora nessun numero pubblicato. [demo]',
    checklist: { ...DEFAULT_CHECKLIST },
    platforms: {
      instagram: { status: 'to_publish', datetime: null, caption },
      tiktok: { status: 'to_publish', datetime: null, caption },
      facebook: { status: 'to_publish', datetime: null, caption },
    },
    revisions: [],
    analytics: emptyAnalytics(),
    createdAt: new Date().toISOString(),
    coverLabel: title.slice(0, 8).toUpperCase(),
    demo: true,
    fromIdea: input.fromIdea,
    commissionedToGrok: true,
  }
}

/** Compat: ogni task video nasce commissionato a Grok Bot (nessuna creazione manuale). */
export const createVideoDraft = createGrokTask
