import type { BrandHealth, BrandId, VideoItem } from '../types'
import { scoreTargetClient } from './target-score'
import { computeOptimizationPlan } from './best-times'

export function computeBrandHealth(brandId: BrandId, videos: VideoItem[]): BrandHealth {
  const own = videos.filter((v) => v.brandId === brandId)
  const inProd = own.filter((v) => v.status === 'in_review' || v.status === 'revision')
  const queue = own.filter((v) => v.status === 'ready')
  const published = own.filter((v) => v.status === 'published')
  const plan = computeOptimizationPlan(brandId, videos)

  const scores = own.map((v) => (v.targetScore ?? scoreTargetClient(v)).score)
  const avgTarget = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0

  const goingWell: string[] = []
  const notWell: string[] = []
  const errors: string[] = []
  const improvements: string[] = []

  if (published.length >= 1) goingWell.push(`${published.length} video pubblicati nel brand`)
  if (avgTarget >= 65) goingWell.push(`Target B2B medio ${avgTarget}/100`)
  if (queue.length > 0) goingWell.push(`${queue.length} video pronti in coda distribuzione`)

  const revisions = own.filter((v) => v.status === 'revision')
  if (revisions.length) notWell.push(`${revisions.length} video in rifacimento`)
  if (avgTarget < 55) notWell.push(`Copertura target B2B bassa (${avgTarget}/100)`)
  if (inProd.length === 0 && queue.length === 0) notWell.push('Nessun video in produzione oggi')

  for (const v of revisions) {
    const last = v.revisions[0]
    if (last) errors.push(`${v.title}: ${last.note}`)
  }
  if (!errors.length && plan.frequency.recommended === 1 && plan.frequency.reason.includes('calano')) {
    errors.push('Performance in calo — frequenza ridotta a 1/giorno')
  }

  improvements.push(plan.nextImprove)
  const weakThemes = own
    .map((v) => v.targetScore ?? scoreTargetClient(v))
    .filter((t) => t.score < 60)
    .flatMap((t) => t.themes)
  if (weakThemes[0]) improvements.push(`Priorità temi target: ${[...new Set(weakThemes)].slice(0, 3).join(', ')}`)

  return {
    brandId,
    inProduction: inProd.length,
    inQueue: queue.length,
    published: published.length,
    avgTargetScore: avgTarget,
    goingWell,
    notWell,
    errors,
    improvements: [...new Set(improvements)],
    coverageNote:
      avgTarget >= 70
        ? 'Buona copertura del target clienti B2B.'
        : 'Copertura target da rafforzare nei prossimi video.',
    demo: true,
  }
}
