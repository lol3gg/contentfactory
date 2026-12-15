import { computeBestTimes, computeOptimizationPlan, topSlotPerPlatform } from '../../lib/best-times'
import { useFactory } from '../../store/FactoryContext'
import type { BestTimeSlot, BrandId, PlatformId } from '../../types'

const LABELS: Record<PlatformId, string> = {
  instagram: 'Instagram Reels',
  tiktok: 'TikTok',
  facebook: 'Facebook Reels',
}

interface Props {
  brandId: BrandId
  compact?: boolean
  top?: Record<PlatformId, BestTimeSlot>
}

export function BestTimesPanel({ brandId, compact, top: topProp }: Props) {
  const { state } = useFactory()
  const slots = computeBestTimes(brandId, state.videos)
  const top = topProp ?? topSlotPerPlatform(slots)
  const plan = computeOptimizationPlan(brandId, state.videos)

  return (
    <section className="panel pad">
      <div className="section-head" style={{ padding: 0, marginBottom: 10 }}>
        <h3>Monitoraggio finestre orarie</h3>
        <span className="demo-chip">Studio automatico · demo</span>
      </div>
      {!compact && (
        <div className="tiny muted" style={{ marginBottom: 10, lineHeight: 1.45 }}>
          Frequenza consigliata: <strong>{plan.frequency.recommended} video/giorno</strong> — {plan.frequency.reason}
          <br />
          Giorni forti: {plan.weekdays.slice(0, 3).map((d) => `${d.day} (${d.score})`).join(' · ')}
        </div>
      )}
      <div className={`best-times-grid${compact ? ' compact' : ''}`}>
        {(Object.keys(LABELS) as PlatformId[]).map((p) => (
          <div key={p} className="best-time-card">
            <strong>{LABELS[p]}</strong>
            <div className="best-time-window">{top[p].window}</div>
            <div className="tiny muted">
              {top[p].label} · score {top[p].score}
            </div>
            {!compact && <p className="tiny muted" style={{ marginTop: 6 }}>{top[p].reason}</p>}
          </div>
        ))}
      </div>
    </section>
  )
}