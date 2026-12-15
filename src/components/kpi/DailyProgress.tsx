import { BRANDS } from '../../data/brands'
import { isToday } from '../../lib/format'
import { useFactory } from '../../store/FactoryContext'
import type { BrandId } from '../../types'

const AGENT_NAME: Record<BrandId, string> = {
  'beauty-suite': 'Agente Beauty Suite',
  'manny-flow': 'Agente Manny Flow',
  devology: 'Agente Devology',
}

interface Props {
  brandId: BrandId
}

/** Slim single-row KPI strip for the active brand project */
export function DailyProgress({ brandId }: Props) {
  const { state } = useFactory()
  const brand = BRANDS[brandId]
  const own = state.videos.filter((v) => v.brandId === brandId)

  const done = own.filter(
    (v) => (v.status === 'ready' || v.status === 'published') && isToday(v.createdAt),
  ).length
  const target = state.brandSettings?.[brandId]?.dailyTarget ?? brand.dailyTarget
  const inReview = own.filter((v) => v.status === 'in_review').length
  const revision = own.filter((v) => v.status === 'revision').length
  const ready = own.filter((v) => v.status === 'ready').length
  const published = own.filter((v) => v.status === 'published').length
  const pct = Math.min(100, (done / Math.max(1, target)) * 100)

  return (
    <div
      className="kpi-strip"
      style={{
        ['--accent' as string]: brand.accent,
        ['--accent-dark' as string]: brand.accentDark,
        ['--accent-soft' as string]: brand.accentSoft,
      }}
    >
      <div className="kpi-strip-brand">
        <span className="project-dot" style={{ background: brand.accent }} />
        <div>
          <strong>Progetto {brand.name}</strong>
          <span className="tiny muted">Ideati da {AGENT_NAME[brandId]}</span>
        </div>
      </div>

      <div className="kpi-strip-goal">
        <span className="kpi-strip-num">
          {done}/{target}
        </span>
        <span className="kpi-strip-goal-text">
          video approvati oggi — target 1–2/giorno
        </span>
        <span className="progress-bar kpi-strip-bar">
          <span style={{ width: `${pct}%` }} />
        </span>
      </div>

      <div className="kpi-strip-stats">
        <span><b>{inReview}</b> in revisione</span>
        <span><b>{revision}</b> in rifacimento</span>
        <span><b>{ready}</b> pronti</span>
        <span><b>{published}</b> pubblicati</span>
      </div>
    </div>
  )
}
