import { buildBrandDailySummary } from '../../lib/daily-summary'
import { computeOptimizationPlan } from '../../lib/best-times'
import { useFactory } from '../../store/FactoryContext'
import type { BrandId } from '../../types'

interface Props {
  brandId: BrandId
}

export function DailySummaryCard({ brandId }: Props) {
  const { state } = useFactory()
  const summary = buildBrandDailySummary(brandId, state.videos)
  const plan = computeOptimizationPlan(brandId, state.videos)
  const shown = summary.publishedToday ?? summary.lastPublished

  const telegramPreview = [
    `Content Factory · ${shown?.title ?? 'Nessun video oggi'}`,
    `${summary.publishedToday ? summary.publishedToday.title : 'in attesa produzione Grok Bot'}`,
    `Views: ${summary.viewsToday.toLocaleString('it-IT')} (${summary.deltaPct >= 0 ? '+' : ''}${summary.deltaPct}% vs ieri)`,
    `Domani (${summary.tomorrowDay}): IG ${summary.bestTimes.instagram} · TT ${summary.bestTimes.tiktok}`,
    `Frequenza: ${plan.frequency.recommended}/giorno`,
    '',
    'Rispondi SÌ o NO al video candidato.',
  ].join('\n')

  return (
    <section className="panel pad daily-summary">
      <div className="section-head" style={{ padding: 0, marginBottom: 10 }}>
        <h3>Riepilogo giornaliero</h3>
        <span className="demo-chip">In app + anteprima Telegram</span>
      </div>
      <div className="daily-summary-grid">
        <div>
          <span className="tiny muted">Video oggi</span>
          <strong>{shown ? shown.title : '—'}</strong>
          <p className="tiny muted">
            {summary.publishedToday ? 'pubblicato oggi' : 'ultimo in archivio'} ·{' '}
            {summary.nextReady ? 'prossimo pronto: ' + summary.nextReady.title : 'coda in produzione'}
          </p>
        </div>
        <div>
          <span className="tiny muted">vs ieri (views medie)</span>
          <strong>
            {summary.viewsToday.toLocaleString('it-IT')}{' '}
            <span className={summary.deltaPct >= 0 ? 'delta-up' : 'delta-down'}>
              {summary.deltaPct >= 0 ? '+' : ''}
              {summary.deltaPct}%
            </span>
          </strong>
        </div>
        <div>
          <span className="tiny muted">Miglior orario domani ({summary.tomorrowDay})</span>
          <p className="tiny">
            IG {summary.bestTimes.instagram} · TT {summary.bestTimes.tiktok} · FB {summary.bestTimes.facebook}
          </p>
        </div>
        <div>
          <span className="tiny muted">Frequenza consigliata</span>
          <strong>{plan.frequency.recommended} video/giorno</strong>
          <p className="tiny muted">{plan.frequency.reason}</p>
        </div>
      </div>
      <pre className="telegram-preview">{telegramPreview}</pre>
      <p className="tiny muted" style={{ marginTop: 6 }}>
        Prossimo miglioramento: {plan.nextImprove}
      </p>
    </section>
  )
}