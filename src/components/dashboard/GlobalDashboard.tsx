import { BRANDS } from '../../data/brands'
import { rollupBrand, trendSeries } from '../../lib/metrics'
import { useVideoQueue } from '../../lib/video-queue'
import type { AgentFeedEntry, AgentId, BrandId } from '../../types'
import { AGENT_PROFILES } from '../../data/agents'
import { useFactory } from '../../store/FactoryContext'
import { Sparkline } from './Sparkline'

const ORDER: { id: BrandId; label: string }[] = [
  { id: 'beauty-suite', label: 'Beauty Suite' },
  { id: 'manny-flow', label: 'Manny Flow' },
  { id: 'devology', label: 'Devology' },
]

function fmt(n: number): string {
  return Math.round(n).toLocaleString('it-IT')
}

function trendLabel(n: number): string {
  const sign = n > 0 ? '+' : ''
  return `${sign}${n.toFixed(0)}%`
}

export function GlobalDashboard() {
  const { state, setActiveTab } = useFactory()
  useVideoQueue()
  const cards = ORDER.map(({ id, label }) => {
    const roll = rollupBrand(state.videos, id)
    return { id, label, accent: BRANDS[id].accent, roll, series: trendSeries(roll.views, roll.trend) }
  })
  const totals = cards.reduce(
    (acc, card) => ({
      views: acc.views + card.roll.views,
      likes: acc.likes + card.roll.likes,
      completion: acc.completion + card.roll.completion,
      n: acc.n + (card.roll.published ? 1 : 0),
    }),
    { views: 0, likes: 0, completion: 0, n: 0 },
  )
  const feed = buildFeed(state.agentFeed ?? [], state.agents)
  const analytics = state.analyticsAgent

  return (
    <div className="px">
      <section className="px-hero">
        <div>
          <p className="px-kicker">Panoramica</p>
          <h2>Come stanno andando i video</h2>
        </div>
        <dl className="px-hero-metrics">
          <div>
            <dt>Views</dt>
            <dd>{fmt(totals.views)}</dd>
          </div>
          <div>
            <dt>Mi piace</dt>
            <dd>{fmt(totals.likes)}</dd>
          </div>
          <div>
            <dt>Completamento</dt>
            <dd>{totals.n ? `${(totals.completion / totals.n).toFixed(0)}%` : '—'}</dd>
          </div>
        </dl>
      </section>

      <section className="px-brand-grid" aria-label="Performance per brand">
        {cards.map((card) => (
          <button key={card.id} type="button" className="px-card" onClick={() => setActiveTab(card.id)}>
            <span className="px-card-bar" style={{ background: card.accent }} />
            <header>
              <h3>{card.label}</h3>
              <span className={card.roll.trend >= 0 ? 'px-trend up' : 'px-trend down'}>{trendLabel(card.roll.trend)}</span>
            </header>
            <Sparkline values={card.series} color={card.accent} />
            <dl>
              <div>
                <dt>Views</dt>
                <dd>{fmt(card.roll.views)}</dd>
              </div>
              <div>
                <dt>Mi piace</dt>
                <dd>{fmt(card.roll.likes)}</dd>
              </div>
              <div>
                <dt>Completati</dt>
                <dd>{card.roll.published ? `${card.roll.completion.toFixed(0)}%` : '—'}</dd>
              </div>
            </dl>
          </button>
        ))}
      </section>

      <section className="px-split">
        <article className="px-panel">
          <h3>Agenti</h3>
          <ul className="px-agents">
            {(Object.keys(AGENT_PROFILES) as AgentId[]).map((id) => {
              const profile = AGENT_PROFILES[id]
              const runtime = state.agents[id]
              return (
                <li key={id}>
                  <span className={`px-dot ${runtime?.status ?? 'idle'}`} style={{ background: profile.accent }} />
                  <div>
                    <strong>{profile.name}</strong>
                    <p>{runtime?.currentActivity || profile.subtitle}</p>
                  </div>
                  <em>{runtime?.status ?? 'idle'}</em>
                </li>
              )
            })}
            <li>
              <span className="px-dot working" style={{ background: BRANDS['beauty-suite'].accent }} />
              <div>
                <strong>Agente Analytics</strong>
                <p>{analytics?.summary || 'In attesa della prima analisi Beauty Suite.'}</p>
              </div>
              <em>{analytics?.status ?? 'idle'}</em>
            </li>
          </ul>
        </article>
        <article className="px-panel">
          <h3>Conversazione agenti</h3>
          <ol className="px-feed">
            {feed.length === 0 && <li className="px-empty">Nessun messaggio ancora. Le proposte dell’agente Analytics compariranno qui.</li>}
            {feed.map((entry) => (
              <li key={entry.id}>
                <header>
                  <strong>{entry.from}</strong>
                  {entry.to ? <span> → {entry.to}</span> : null}
                  <time>{new Date(entry.at).toLocaleString('it-IT', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</time>
                </header>
                <p>{entry.text}</p>
              </li>
            ))}
          </ol>
        </article>
      </section>
    </div>
  )
}

function buildFeed(
  stored: AgentFeedEntry[],
  agents: ReturnType<typeof useFactory>['state']['agents'],
): AgentFeedEntry[] {
  const fromAgents: AgentFeedEntry[] = (Object.keys(agents) as AgentId[]).flatMap((id) =>
    (agents[id]?.messages ?? []).slice(-4).map((message) => ({
      id: message.id,
      at: message.at,
      from: AGENT_PROFILES[id].name,
      text: message.content,
      kind: 'chat' as const,
    })),
  )
  return [...stored, ...fromAgents].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 24)
}
