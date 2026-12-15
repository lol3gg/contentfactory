import { useMemo, useState } from 'react'
import { BRANDS } from '../../data/brands'
import { isBrandPaused, loopLabel, PAUSED_LABEL, platformsLabel } from '../../data/loop-scope'
import { computeOptimizationPlan } from '../../lib/best-times'
import { isToday } from '../../lib/format'
import { STATUS_IT } from '../../lib/supervision'
import { useFactory } from '../../store/FactoryContext'
import type { BrandId } from '../../types'
import { BestTimesPanel } from '../social/BestTimesPanel'
import { SocialConnections } from '../social/SocialConnections'
import { BrandHealthPanel } from './BrandHealthPanel'
import { DailySummaryCard } from './DailySummaryCard'

interface Props {
  brandId: BrandId
}

export function BrandOverview({ brandId }: Props) {
  const { state, brandVideos, setBrandView, syncBrandStats, sendTelegramDaily } = useFactory()
  const brand = BRANDS[brandId]
  const settings = state.brandSettings[brandId]
  const paused = isBrandPaused(settings)
  const [syncMsg, setSyncMsg] = useState('')
  const [tgMsg, setTgMsg] = useState('')

  const plan = useMemo(() => computeOptimizationPlan(brandId, state.videos), [brandId, state.videos])

  const done = brandVideos.filter(
    (v) => (v.status === 'ready' || v.status === 'published') && isToday(v.createdAt),
  ).length

  async function onSync() {
    setSyncMsg(await syncBrandStats(brandId))
  }

  async function onTelegramSend() {
    const candidate = brandVideos.find((v) => v.status === 'in_review' || v.status === 'ready')
    setTgMsg(await sendTelegramDaily(candidate?.id))
  }

  return (
    <div className="stack-gap brand-overview">
      <div className="kpi-strip">
        <div className="kpi-strip-brand">
          <span className="project-dot" style={{ background: brand.accent }} />
          <div>
            <strong>Supervisione · {brand.name}</strong>
            <span className="tiny muted">{brand.tagline}</span>
          </div>
        </div>
        <div className="kpi-strip-goal">
          <span className="kpi-strip-num">
            {done}/{settings.dailyTarget}
          </span>
          <span className="kpi-strip-goal-text">video pronti/pubblicati oggi · vincolo in Parametri</span>
          <span className="progress-bar kpi-strip-bar">
            <span style={{ width: Math.min(100, (done / Math.max(1, settings.dailyTarget)) * 100) + '%' }} />
          </span>
        </div>
        <div className="kpi-strip-stats">
          <span>
            <b>{brandVideos.filter((v) => v.status === 'in_production').length}</b> {STATUS_IT.in_production.toLowerCase()}
          </span>
          <span>
            <b>{brandVideos.filter((v) => v.status === 'in_review' || v.status === 'revision').length}</b> in revisione
          </span>
          <span>
            <b>{brandVideos.filter((v) => v.status === 'published').length}</b> pubblicati
          </span>
        </div>
      </div>

      <DailySummaryCard brandId={brandId} />

      <section className="panel pad">
        <div className="section-head" style={{ padding: 0, marginBottom: 8 }}>
          <h3>Conferma giornaliera Telegram</h3>
          <span className="demo-chip">{paused ? PAUSED_LABEL : loopLabel(brandId, settings)}</span>
        </div>
        <p className="tiny muted" style={{ marginBottom: 6 }}>
          {paused
            ? 'Brand in pausa: nessuna produzione e nessuna conferma giornaliera per ora. Riattivabile da Parametri.'
            : 'Dopo il Sì: programmazione ' + platformsLabel(settings) + '.'}
        </p>
        <p className="tiny muted" style={{ marginBottom: 10, lineHeight: 1.45 }}>
          Invia ora il candidato del brand e attendi SÌ/NO su Telegram (orario loop: {state.connections.telegram.sendTime}).
          Frequenza dinamica consigliata: <strong>{plan.frequency.recommended} video/giorno</strong> — {plan.frequency.reason}
        </p>
        <div className="actions-row" style={{ flexWrap: 'wrap', gap: 8 }}>
          <button type="button" className="btn btn-primary" disabled={paused} onClick={() => void onTelegramSend()}>
            Invia conferma Telegram per {brand.shortName}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setBrandView('queue')}>
            Apri coda video
          </button>
        </div>
        {tgMsg && <p className="tiny muted" style={{ marginTop: 8 }}>{tgMsg}</p>}
      </section>

      <BrandHealthPanel brandId={brandId} />

      <div className="overview-grid two">
        <section className="panel pad">
          <h3>Target & tono</h3>
          <p className="muted" style={{ fontSize: '0.88rem', lineHeight: 1.45 }}>
            <strong>Audience:</strong> {brand.audience}
          </p>
          <p className="muted" style={{ fontSize: '0.88rem', lineHeight: 1.45, marginTop: 8 }}>
            {settings.targetNotes || '—'}
          </p>
          <p className="tiny muted" style={{ marginTop: 10 }}>
            Tono: {settings.toneNotes || '—'}
          </p>
          <p className="tiny muted" style={{ marginTop: 10 }}>
            Vincolo giornaliero: {settings.dailyTarget} video · auto-pubblicazione:{' '}
            {settings.autoPublishAtBestTime ? 'attiva dopo Sì' : 'disattiva'}
          </p>
        </section>

        <BestTimesPanel brandId={brandId} compact top={plan.topSlots} />
      </div>

      <section className="panel pad">
        <h3 style={{ marginBottom: 8 }}>Ottimizzazione dinamica</h3>
        <p className="tiny muted" style={{ marginBottom: 10 }}>
          Prossimo miglioramento: <strong>{plan.nextImprove}</strong>
        </p>
        <div className="best-times-grid compact">
          {plan.weekdays.slice(0, 5).map((w) => (
            <div key={w.day} className="best-time-card">
              <strong>{w.day}</strong>
              <div className="best-time-window">score {w.score}</div>
              <div className="tiny muted">{w.reason}</div>
            </div>
          ))}
        </div>
      </section>

      <SocialConnections brandId={brandId} onSync={onSync} syncMsg={syncMsg} />
    </div>
  )
}
