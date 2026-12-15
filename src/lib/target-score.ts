import type { BrandId, VideoItem } from '../types'

export const AUDIENCE: Record<BrandId, { label: string; noun: string; keywords: string[] }> = {
  'beauty-suite': {
    label: 'Titolari di centri estetici',
    noun: 'titolari',
    keywords: ['agenda', 'estetic', 'centro', 'salone', 'client', 'appuntament', 'reminder', 'listino', 'prenot', 'no-show'],
  },
  'manny-flow': {
    label: 'Titolari di imprese edili',
    noun: 'titolari',
    keywords: ['cantiere', 'rapportin', 'sal', 'preventiv', 'edil', 'ore', 'squadr', 'costi', 'document'],
  },
  devology: {
    label: 'PMI / clienti software su misura',
    noun: 'decisori PMI',
    keywords: ['excel', 'whatsapp', 'software', 'gestional', 'automaz', 'pmi', 'process', 'su misura', 'template', 'ai'],
  },
}

export interface TargetScore {
  score: number
  inTargetPct: number
  reachTarget: number
  estimated: boolean
  audience: string
  topic: string
  label: string
}

const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n))

export function brandAvgViews(brandId: BrandId, videos: VideoItem[]): number {
  const perf = videos.filter((v) => v.brandId === brandId && v.analytics.views.value > 0)
  if (!perf.length) return 1200
  return Math.round(perf.reduce((a, v) => a + v.analytics.views.value, 0) / perf.length)
}

/** Punteggio 0–100: quanto il video raggiunge il suo target B2B esatto (demo, euristico). */
export function targetScore(v: VideoItem, avgViews = 1200): TargetScore {
  const aud = AUDIENCE[v.brandId]
  const text = `${v.title} ${v.hook} ${v.problemB2B} ${v.angle}`.toLowerCase()
  const hits = aud.keywords.filter((k) => text.includes(k)).length
  const kw = Math.min(24, hits * 8)
  const a = v.analytics
  const views = a.views.value
  const estimated = views <= 0
  let score: number
  let reach: number
  if (estimated) {
    score = clamp(Math.round(40 + kw * 1.5), 35, 82)
    reach = Math.round(avgViews * 0.85)
  } else {
    const ctr = Math.min(18, a.profileCtr.value * 4)
    const b2b = Math.min(18, (a.b2bClicks.value / views) * 1000 * 3)
    const q = a.comments.length ? (a.comments.filter((c) => c.isB2BQuestion).length / a.comments.length) * 10 : 0
    const comp = Math.min(12, (a.completionRate.value / 40) * 12)
    score = clamp(Math.round(12 + kw + ctr + b2b + q + comp), 20, 97)
    reach = a.reach && a.reach.value > 0 ? a.reach.value : Math.round(views * 0.84)
  }
  const reachTarget = Math.round((reach * score) / 100)
  return {
    score,
    inTargetPct: score,
    reachTarget,
    estimated,
    audience: aud.label,
    topic: v.angle,
    label: `Reach target B2B: ${reachTarget.toLocaleString('it-IT')} ${aud.noun}${estimated ? ' (stima)' : ''} · ${score}% in target`,
  }
}

export function targetReachLabel(v: VideoItem, avgViews = 1200): string {
  return targetScore(v, avgViews).label
}

/** Temi che attraggono meglio il target: da prioritizzare nei prossimi video. */
export function topTopics(brandId: BrandId, videos: VideoItem[]) {
  const avg = brandAvgViews(brandId, videos)
  const groups = new Map<string, number[]>()
  for (const v of videos.filter((x) => x.brandId === brandId)) {
    const s = targetScore(v, avg).score
    groups.set(v.angle, [...(groups.get(v.angle) ?? []), s])
  }
  return [...groups.entries()]
    .map(([topic, xs]) => ({ topic, avgScore: Math.round(xs.reduce((a, b) => a + b, 0) / xs.length), videos: xs.length }))
    .sort((a, b) => b.avgScore - a.avgScore)
    .slice(0, 3)
}

// ───────── Compat: scoring salvato sul video (storage / brand-health / telegram) ─────────
import type { TargetClientScore } from '../types'

export function scoreTargetClient(v: VideoItem): TargetClientScore {
  const ts = targetScore(v)
  const text = `${v.title} ${v.hook} ${v.problemB2B} ${v.angle}`.toLowerCase()
  const themes = AUDIENCE[v.brandId].keywords.filter((k) => text.includes(k)).slice(0, 3)
  return {
    score: ts.score,
    audienceLabel: ts.audience,
    themes: themes.length ? themes : [v.angle],
    rationale: ts.estimated ? 'Stima pre-pubblicazione su keyword del target. [demo]' : 'Calcolato da CTR profilo, richieste B2B, commenti e completamento. [demo]',
    demo: true,
  }
}

export function ensureTargetScore(v: VideoItem): VideoItem {
  return v.targetScore ? v : { ...v, targetScore: scoreTargetClient(v) }
}
