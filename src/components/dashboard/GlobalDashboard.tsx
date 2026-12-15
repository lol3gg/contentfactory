import { BRANDS } from '../../data/brands'
import { brandFeed, countFeed } from '../../lib/brand-feed'
import { useVideoQueue } from '../../lib/video-queue'
import type { BrandId } from '../../types'
import { useFactory } from '../../store/FactoryContext'

const BRAND_ORDER: { id: BrandId; label: string }[] = [
  { id: 'beauty-suite', label: 'Beauty Suite' },
  { id: 'manny-flow', label: 'Manny Flow' },
  { id: 'devology', label: 'Devology' },
]

function generalStatus(dailyTarget: number, inQueue: number, approved: number): string {
  if (dailyTarget <= 0) return 'In pausa'
  if (inQueue > 0) return 'Coda attiva'
  if (approved > 0) return 'In pubblicazione'
  return 'In linea'
}

export function GlobalDashboard() {
  const { state, setActiveTab } = useFactory()
  const queue = useVideoQueue()

  return (
    <div className="cf-page">
      <div className="cf-dash-grid">
        {BRAND_ORDER.map(({ id, label }) => {
          const brand = BRANDS[id]
          const items = brandFeed(id, state.videos, queue)
          const counts = countFeed(items)
          const ideas = (state.ideaChats[id] ?? []).filter((m) => m.role === 'user').slice(-3).reverse()
          const status = generalStatus(state.brandSettings[id]?.dailyTarget ?? brand.dailyTarget, counts['in-coda'], counts.approvato)

          return (
            <article key={id} className="cf-brand-card panel">
              <header className="cf-brand-card-head">
                <h2>{label}</h2>
                <p className="cf-kicker">{status}</p>
              </header>
              <dl className="cf-stats">
                <div>
                  <dt>In coda</dt>
                  <dd>{counts['in-coda']}</dd>
                </div>
                <div>
                  <dt>Approvati</dt>
                  <dd>{counts.approvato}</dd>
                </div>
                <div>
                  <dt>Pubblicati</dt>
                  <dd>{counts.pubblicato}</dd>
                </div>
                <div>
                  <dt>Annullati</dt>
                  <dd>{counts.annullato}</dd>
                </div>
              </dl>
              <div className="cf-ideas-preview">
                <h3>Prossime idee</h3>
                {ideas.length === 0 ? (
                  <p className="muted tiny">Nessuna idea.</p>
                ) : (
                  <ul>
                    {ideas.map((idea) => (
                      <li key={idea.id}>{idea.content}</li>
                    ))}
                  </ul>
                )}
              </div>
              <button type="button" className="cf-text-btn" onClick={() => setActiveTab(id)}>
                Apri {label}
              </button>
            </article>
          )
        })}
      </div>
    </div>
  )
}
