import { computeBrandHealth } from '../../lib/brand-health'
import { rollupBrandAnalytics } from '../../lib/analytics-engine'
import { useFactory } from '../../store/FactoryContext'
import type { BrandId } from '../../types'

interface Props {
  brandId: BrandId
}

export function BrandHealthPanel({ brandId }: Props) {
  const { state } = useFactory()
  const health = computeBrandHealth(brandId, state.videos)
  const analytics = rollupBrandAnalytics(brandId, state.videos)

  return (
    <div className="stack-gap">
      <section className="panel pad">
        <div className="section-head" style={{ padding: 0, marginBottom: 10 }}>
          <h3>Supervisione produzione</h3>
          <span className="demo-chip">Solo supervisione</span>
        </div>
        <div className="health-kpis">
          <span><b>{health.inProduction}</b> in produzione</span>
          <span><b>{health.inQueue}</b> in coda</span>
          <span><b>{health.published}</b> pubblicati</span>
          <span><b>{health.avgTargetScore}</b>/100 target B2B</span>
        </div>
        <p className="tiny muted" style={{ marginTop: 8 }}>{health.coverageNote}</p>
        <div className="health-cols">
          <div>
            <strong className="ok-label">Cosa va bene</strong>
            <ul>{health.goingWell.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
          <div>
            <strong className="warn-label">Cosa non va</strong>
            <ul>
              {health.notWell.length ? health.notWell.map((x) => <li key={x}>{x}</li>) : <li>Nessun alert</li>}
            </ul>
          </div>
          <div>
            <strong>Errori / bug</strong>
            <ul>
              {health.errors.length ? health.errors.map((x) => <li key={x}>{x}</li>) : <li>Nessuno</li>}
            </ul>
          </div>
          <div>
            <strong>Note di miglioramento</strong>
            <ul>{health.improvements.map((x) => <li key={x}>{x}</li>)}</ul>
          </div>
        </div>
      </section>

      <section className="panel pad">
        <div className="section-head" style={{ padding: 0, marginBottom: 10 }}>
          <h3>Analytics per piattaforma</h3>
          <span className="demo-chip">Demo · TikTok incluso</span>
        </div>
        <div className="analytics-plat-grid">
          {(['instagram', 'tiktok', 'facebook'] as const).map((p) => {
            const row = analytics.byPlatform[p]
            return (
              <div key={p} className="analytics-plat-card">
                <strong>{p === 'instagram' ? 'IG Reels' : p === 'tiktok' ? 'TikTok' : 'FB Reels'}</strong>
                <div className="tiny muted">avg views {row.avgViews.toLocaleString('it-IT')}</div>
                <div className="tiny muted">watch {row.avgWatchTimeSec}s · ER {row.engagementRate}%</div>
                <div className="tiny muted">follower +{row.followerGrowth}</div>
                {p === 'tiktok' && (
                  <div className="tiny muted">
                    like ~{row.likes} · commenti {row.comments} · share {row.shares}
                  </div>
                )}
                {row.topVideos[0] && (
                  <p className="tiny" style={{ marginTop: 6 }}>
                    Top: {row.topVideos[0].title}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
