import { BRANDS } from '../../data/brands'
import { AUDIENCE, topTopics } from '../../lib/target-score'
import { brandAnalytics, PLATFORM_LABEL, PLATFORMS } from '../../lib/analytics-engine'
import { bestWeekdays, computeBestTimes, improvementHints, recommendFrequency, topSlotPerPlatform } from '../../lib/best-times'
import { buildBrandDailySummary } from '../../lib/daily-summary'
import { useFactory } from '../../store/FactoryContext'
import type { BrandId } from '../../types'

export function AnalyticsEnginePanel({ brandId }: { brandId: BrandId }) {
  const { state } = useFactory()
  const brand = BRANDS[brandId]
  const an = brandAnalytics(brandId, state.videos)
  const topics = topTopics(brandId, state.videos)
  const rows = [...PLATFORMS.map((p) => ({ key: p, label: PLATFORM_LABEL[p], r: an.perPlatform[p] })), { key: 'tot', label: 'Totale brand', r: an.total }]
  return (
    <section className="panel pad">
      <div className="section-head" style={{ padding: 0, marginBottom: 8 }}>
        <h3>Analytics engine · {brand.shortName}</h3>
        <span className="demo-chip">Ripartizione piattaforme demo</span>
      </div>
      <table className="loop-table">
        <thead>
          <tr>
            <th>Piattaforma</th>
            <th>Views medie</th>
            <th>Watch time medio</th>
            <th>Engagement</th>
            <th>Crescita follower</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((x) => (
            <tr key={x.key} className={x.key === 'tot' ? 'total' : ''}>
              <td>{x.label}</td>
              <td>{x.r.avgViews.toLocaleString('it-IT')}</td>
              <td>{x.r.avgWatchSec}s</td>
              <td>{x.r.engagementPct}%</td>
              <td>+{x.r.followerGrowth}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="diag-grid" style={{ marginTop: 10 }}>
        <div className="diag-col notes">
          <h4>Migliori video del brand</h4>
          <ul>
            {an.best.length === 0 && <li>Nessun video con numeri ancora.</li>}
            {an.best.map((b) => (
              <li key={b.video.id}>
                <strong>{b.video.title}</strong> · {b.views.toLocaleString('it-IT')} views · eng. {b.engagementPct}%
                <br />
                <span className="tiny muted">
                  Target score {b.targetScore}/100 · {b.reachLabel}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="diag-col notes">
          <h4>Target: {AUDIENCE[brandId].label}</h4>
          <p className="tiny muted" style={{ margin: '0 0 6px' }}>Temi da prioritizzare (score medio 0–100)</p>
          <ul>
            {topics.map((t) => (
              <li key={t.topic}>
                <span className={'hint-area ' + (t.avgScore >= 65 ? 'ok' : 'fix')}>{t.avgScore}</span> {t.topic}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

export function OptimizationPanel({ brandId }: { brandId: BrandId }) {
  const { state } = useFactory()
  const brand = BRANDS[brandId]
  const top = topSlotPerPlatform(computeBestTimes(brandId, state.videos))
  const freq = recommendFrequency(brandId, state.videos)
  const days = bestWeekdays(brandId, state.videos)
  const hints = improvementHints(brandId, state.videos)
  return (
    <section className="panel pad">
      <div className="section-head" style={{ padding: 0, marginBottom: 8 }}>
        <h3>Ottimizzazione automatica · {brand.shortName}</h3>
        <span className="demo-chip">Monitoraggio finestre orarie · demo</span>
      </div>
      <div className="opt-grid">
        <div className="opt-box">
          <h4>Orari migliori</h4>
          {PLATFORMS.map((p) => (
            <div key={p} className="opt-row">
              <span>{PLATFORM_LABEL[p]}</span>
              <strong>{top[p].window}</strong>
            </div>
          ))}
        </div>
        <div className="opt-box">
          <h4>Frequenza consigliata</h4>
          <div className={'freq-big f' + freq.perDay}>{freq.perDay}/giorno</div>
          <p className="tiny muted">{freq.reason}</p>
        </div>
        <div className="opt-box">
          <h4>Giorni migliori</h4>
          {days.map((d) => (
            <div key={d.day} className="opt-row">
              <span>{d.day}</span>
              <strong>{d.score}</strong>
            </div>
          ))}
        </div>
        <div className="opt-box">
          <h4>Da migliorare nel prossimo video</h4>
          {hints.map((h) => (
            <p key={h.area} className="tiny" style={{ margin: '0 0 4px' }}>
              <span className={'hint-area ' + h.status}>{h.area}</span> {h.text}
            </p>
          ))}
        </div>
      </div>
    </section>
  )
}

export function DailySummaryCard({ brandId, showWhatsApp }: { brandId: BrandId; showWhatsApp?: boolean }) {
  const { state } = useFactory()
  const brand = BRANDS[brandId]
  const s = buildBrandDailySummary(brandId, state.videos)
  const shown = s.publishedToday ?? s.lastPublished
  return (
    <section className="panel pad daily-card">
      <div className="section-head" style={{ padding: 0, marginBottom: 8 }}>
        <h3>Riepilogo giornaliero · {brand.shortName}</h3>
        <span className="demo-chip">Anteprima WhatsApp · demo</span>
      </div>
      <div className="daily-grid">
        <div>
          <span className="tiny muted">{s.publishedToday ? 'Pubblicato oggi' : 'Nessun video pubblicato oggi · ultimo'}</span>
          <strong>{shown ? shown.title : '—'}</strong>
        </div>
        <div>
          <span className="tiny muted">Performance vs giorno precedente</span>
          <strong className={s.deltaPct >= 0 ? 'up' : 'down'}>
            {s.deltaPct >= 0 ? '+' : ''}
            {s.deltaPct}% · {s.viewsToday.toLocaleString('it-IT')} views
          </strong>
        </div>
        <div>
          <span className="tiny muted">Miglior orario per domani ({s.tomorrowDay}{s.tomorrowStrong ? ' · giorno forte' : ''})</span>
          <strong>
            IG {s.bestTimes.instagram.split('–')[0]} · TT {s.bestTimes.tiktok.split('–')[0]} · FB {s.bestTimes.facebook.split('–')[0]}
          </strong>
        </div>
        <div>
          <span className="tiny muted">Frequenza consigliata</span>
          <strong>{s.frequency.perDay} video/giorno</strong>
        </div>
      </div>
      {showWhatsApp && <pre className="wa-preview">{s.whatsappText}</pre>}
    </section>
  )
}
