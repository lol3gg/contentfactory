import type { BrandId, VideoItem, VideoStatus } from '../types'
import { improvementHints } from './best-times'
import { brandAvgViews, targetScore } from './target-score'

export const STATUS_ORDER: VideoStatus[] = ['in_production', 'in_review', 'revision', 'ready', 'published']
export const STATUS_IT: Record<VideoStatus, string> = {
  in_production: 'In produzione',
  in_review: 'In revisione',
  revision: 'Rifacimento',
  ready: 'Pronto',
  published: 'Pubblicato',
}

export function brandStatusCounts(brandId: BrandId, videos: VideoItem[]): Record<VideoStatus, number> {
  const out: Record<VideoStatus, number> = { in_production: 0, in_review: 0, revision: 0, ready: 0, published: 0 }
  for (const v of videos) if (v.brandId === brandId) out[v.status] += 1
  return out
}

export function brandDiagnostics(brandId: BrandId, videos: VideoItem[]) {
  const good: string[] = []
  const bad: string[] = []
  const avgV = brandAvgViews(brandId, videos)
  const own = videos.filter((v) => v.brandId === brandId)
  for (const v of own.filter((x) => x.analytics.views.value > 0)) {
    const a = v.analytics
    const d = a.views.deltaPct
    const c = Math.round((a.completionRate.value - a.completionRate.brandAvg) * 10) / 10
    if (d >= 5) good.push(`“${v.title}”: ${a.views.value.toLocaleString('it-IT')} views (+${d}% vs media brand)`)
    else if (d <= -5) bad.push(`“${v.title}”: views ${d}% vs media brand`)
    if (c >= 3) good.push(`“${v.title}”: completamento +${c} pt sopra media`)
    else if (c < 0) bad.push(`“${v.title}”: completamento ${c} pt sotto media (drop troppo veloce)`)
    const ts = targetScore(v, avgV)
    if (ts.score >= 70) good.push(`Target ${ts.audience.toLowerCase()}: ${ts.score}/100 su “${v.title}”`)
    else if (ts.score < 55) bad.push(`Target debole (${ts.score}/100) su “${v.title}”: tema poco specifico`)
  }
  const rev = own.filter((v) => v.status === 'revision')
  if (rev.length) bad.push(`${rev.length} video in rifacimento: ultima nota “${rev[0].revisions[0]?.note ?? 'da definire'}”`)
  const prod = own.filter((v) => v.status === 'in_production')
  if (prod.length) good.push(`${prod.length} task in produzione da Grok Bot`)
  if (!good.length) good.push('Pipeline attiva: nessun blocco rilevato. [demo]')
  if (!bad.length) bad.push('Nessuna criticità rilevata sui dati attuali.')
  return { good: good.slice(0, 4), bad: bad.slice(0, 4) }
}

export interface SupervisionAlert {
  id: string
  level: 'error' | 'warn' | 'info'
  text: string
}

const BASE_ALERTS: Record<BrandId, SupervisionAlert[]> = {
  devology: [
    { id: 'dv-tts', level: 'warn', text: 'Pronuncia TTS da rifinire: termini inglesi (software house, template).' },
    { id: 'dv-tt', level: 'error', text: 'Token API TikTok scaduto: rinnova in Collegamenti.' },
  ],
  'manny-flow': [
    { id: 'mf-drop', level: 'warn', text: 'Drop troppo veloce intorno ai 6s sull’ultimo video.' },
    { id: 'mf-fb', level: 'info', text: 'Facebook Page API: lettura statistiche in modalità demo.' },
  ],
  'beauty-suite': [
    { id: 'bs-ig', level: 'error', text: 'Instagram Graph: permesso instagram_content_publish mancante.' },
    { id: 'bs-tts', level: 'warn', text: 'Voce italiana: attacco prima parola leggermente secco.' },
  ],
}

export function brandAlerts(brandId: BrandId, videos: VideoItem[]): SupervisionAlert[] {
  const dyn: SupervisionAlert[] = videos
    .filter((v) => v.brandId === brandId && v.status === 'revision')
    .map((v) => ({ id: 'rev-' + v.id, level: 'warn' as const, text: `Rifacimento “${v.title}”: ${v.revisions[0]?.note ?? 'nota mancante'}` }))
  return [...BASE_ALERTS[brandId], ...dyn].slice(0, 4)
}

export function brandImprovementNotes(brandId: BrandId, videos: VideoItem[]) {
  return improvementHints(brandId, videos)
}
