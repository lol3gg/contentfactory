import { BRANDS } from '../../data/brands'
import { brandImprovementNotes, brandAlerts, brandDiagnostics, brandStatusCounts, STATUS_IT, STATUS_ORDER } from '../../lib/supervision'
import { brandAvgViews, targetScore } from '../../lib/target-score'
import { useFactory } from '../../store/FactoryContext'
import type { BrandId } from '../../types'

export function StatusStrip({ brandId, inline }: { brandId: BrandId; inline?: boolean }) {
  const { state } = useFactory()
  const counts = brandStatusCounts(brandId, state.videos)
  return (
    <div className={'status-strip' + (inline ? ' inline' : '')}>
      {STATUS_ORDER.map((s) => (
        <span key={s} className={'status-pill ' + s}>
          {STATUS_IT[s]} <b>{counts[s]}</b>
        </span>
      ))}
      <span className="sup-note">La creazione dei video avviene solo via chat con Grok Bot.</span>
    </div>
  )
}

export function BrandQueueAtGlance({ brandId }: { brandId: BrandId }) {
  const { state, setSelectedVideoId, setBrandView } = useFactory()
  const brand = BRANDS[brandId]
  const avg = brandAvgViews(brandId, state.videos)
  const rank = { in_production: 0, in_review: 1, revision: 2, ready: 3, published: 4 }
  const list = state.videos.filter((v) => v.brandId === brandId).sort((a, b) => rank[a.status] - rank[b.status])
  return (
    <section className="panel pad">
      <div className="section-head" style={{ padding: 0, marginBottom: 8 }}>
        <h3>Video in produzione / in coda · {brand.shortName}</h3>
        <span className="demo-chip">Stato live demo</span>
      </div>
      <ul className="glance-list">
        {list.map((v) => {
          const ts = targetScore(v, avg)
          return (
            <li key={v.id}>
              <button
                type="button"
                onClick={() => {
                  setSelectedVideoId(v.id)
                  setBrandView('queue')
                }}
              >
                <span className="glance-top">
                  <strong>{v.title}</strong>
                  <span className={'status-pill ' + v.status}>{STATUS_IT[v.status]}</span>
                  {v.commissionedToGrok && <span className="grok-badge">Commissionato a Grok Bot</span>}
                </span>
                <span className="tiny muted">
                  {v.analytics.views.value > 0 ? v.analytics.views.value.toLocaleString('it-IT') + ' views · ' : ''}
                  {ts.label}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

const LEVEL_LABEL = { error: 'Errore', warn: 'Attenzione', info: 'Info' } as const

export function DiagnosticCard({ brandId }: { brandId: BrandId }) {
  const { state } = useFactory()
  const brand = BRANDS[brandId]
  const diag = brandDiagnostics(brandId, state.videos)
  const alerts = brandAlerts(brandId, state.videos)
  const notes = brandImprovementNotes(brandId, state.videos)
  return (
    <section className="panel pad">
      <div className="section-head" style={{ padding: 0, marginBottom: 10 }}>
        <h3>Diagnostica supervisione · {brand.shortName}</h3>
        <span className="demo-chip">Segnalazioni dimostrative</span>
      </div>
      <div className="diag-grid">
        <div className="diag-col good">
          <h4>✅ Cosa sta andando bene</h4>
          <ul>
            {diag.good.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </div>
        <div className="diag-col bad">
          <h4>⚠️ Cosa non sta funzionando</h4>
          <ul>
            {diag.bad.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="diag-grid" style={{ marginTop: 10 }}>
        <div className="diag-col alerts">
          <h4>Errori / bug segnalati</h4>
          <ul>
            {alerts.map((a) => (
              <li key={a.id}>
                <span className={'alert-level ' + a.level}>{LEVEL_LABEL[a.level]}</span> {a.text}
              </li>
            ))}
          </ul>
        </div>
        <div className="diag-col notes">
          <h4>Note di miglioramento</h4>
          <ul>
            {notes.map((n) => (
              <li key={n.area}>
                <span className={'hint-area ' + n.status}>{n.area}</span> {n.text}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
