import { useMemo, useState, type FormEvent } from 'react'
import { ExternalLink, Plus, UserRound } from 'lucide-react'
import { formatWhen } from '../../lib/format'
import { PUBLISH_LINKS } from '../../lib/publish-links'
import { useFactory } from '../../store/FactoryContext'
import type { PlatformId, PlatformStatus, PersonalVideoStatus } from '../../types'

const PLATFORM_LABEL: Record<PlatformId, string> = {
  instagram: 'Instagram',
  tiktok: 'TikTok',
  facebook: 'Facebook',
}

const STATUS_LABEL: Record<PersonalVideoStatus, string> = {
  draft: 'Bozza / da registrare',
  ready_manual: 'Pronto · pubblicazione manuale',
  published_manual: 'Pubblicato manualmente',
}

const PLATFORM_STATUS: { value: PlatformStatus; label: string }[] = [
  { value: 'to_publish', label: 'Da pubblicare' },
  { value: 'scheduled', label: 'Programmato' },
  { value: 'published', label: 'Pubblicato' },
]

export function PersonalProfile() {
  const {
    state,
    setPersonalView,
    setPersonalVideoId,
    createPersonalVideo,
    updatePersonalVideoStatus,
    setPersonalPlatformStatus,
    setPersonalSocialStatus,
    syncPersonalStats,
  } = useFactory()
  const personal = state.personal
  const [title, setTitle] = useState('')
  const [topic, setTopic] = useState('')
  const [duration, setDuration] = useState(45)
  const [syncMsg, setSyncMsg] = useState('')
  const [showForm, setShowForm] = useState(false)

  const selected =
    personal.videos.find((v) => v.id === personal.selectedVideoId) ?? personal.videos[0] ?? null

  const aggregate = useMemo(() => {
    const plats = Object.values(personal.metrics)
    return {
      views: plats.reduce((a, p) => a + p.views, 0),
      reach: plats.reduce((a, p) => a + p.reach, 0),
      comments: plats.reduce((a, p) => a + p.comments, 0),
      followers: plats.reduce((a, p) => a + p.followers, 0),
      growth: plats.reduce((a, p) => a + p.followerGrowth, 0),
    }
  }, [personal.metrics])

  function onCreate(e: FormEvent) {
    e.preventDefault()
    createPersonalVideo({ title, topicNote: topic, durationSec: duration })
    setTitle('')
    setTopic('')
    setShowForm(false)
  }

  async function onSync() {
    setSyncMsg(await syncPersonalStats())
  }

  return (
    <div className="stack-gap personal-profile">
      <section className="panel pad personal-banner">
        <div className="personal-banner-head">
          <div className="personal-avatar" aria-hidden>
            <UserRound size={28} />
          </div>
          <div>
            <h2>Profilo Personale · {personal.displayName}</h2>
            <p className="muted" style={{ fontSize: '0.9rem', lineHeight: 1.45, maxWidth: 720 }}>
              Account Instagram, Facebook e TikTok <strong>personali</strong> — completamente separati dai brand
              aziendali Devology, Manny Flow e Beauty Suite. Nessun video o metrica brand viene mescolato qui.
            </p>
          </div>
          <span className="demo-chip">Sezione personale · demo</span>
        </div>
      </section>

      <div className="brand-view-bar">
        <div className="view-toggle" role="tablist" aria-label="Viste profilo personale">
          <button
            type="button"
            role="tab"
            className={personal.view === 'videos' ? 'active' : ''}
            aria-selected={personal.view === 'videos'}
            onClick={() => setPersonalView('videos')}
          >
            Video parlati
          </button>
          <button
            type="button"
            role="tab"
            className={personal.view === 'analytics' ? 'active' : ''}
            aria-selected={personal.view === 'analytics'}
            onClick={() => setPersonalView('analytics')}
          >
            Analitiche personali
          </button>
        </div>
        {personal.view === 'videos' && (
          <button type="button" className="btn btn-primary" onClick={() => setShowForm((v) => !v)}>
            <Plus size={16} /> Registra video parlato (tracciamento)
          </button>
        )}
      </div>

      {personal.view === 'analytics' && (
        <div className="stack-gap">
          <section className="panel pad">
            <div className="section-head" style={{ padding: 0, marginBottom: 10 }}>
              <h3>Aggregato personale (3 piattaforme)</h3>
              <span className="demo-chip">Distinto dai brand</span>
            </div>
            <div className="personal-metrics-grid">
              <div className="metric-card">
                <span className="kpi-label">Views</span>
                <strong>{aggregate.views.toLocaleString('it-IT')}</strong>
              </div>
              <div className="metric-card">
                <span className="kpi-label">Reach</span>
                <strong>{aggregate.reach.toLocaleString('it-IT')}</strong>
              </div>
              <div className="metric-card">
                <span className="kpi-label">Commenti</span>
                <strong>{aggregate.comments.toLocaleString('it-IT')}</strong>
              </div>
              <div className="metric-card">
                <span className="kpi-label">Follower totali</span>
                <strong>{aggregate.followers.toLocaleString('it-IT')}</strong>
              </div>
              <div className="metric-card">
                <span className="kpi-label">Crescita follower</span>
                <strong className="trend-up">+{aggregate.growth.toLocaleString('it-IT')}</strong>
              </div>
            </div>
          </section>

          <section className="panel pad">
            <div className="section-head" style={{ padding: 0, marginBottom: 10 }}>
              <h3>Metriche per piattaforma</h3>
              <button type="button" className="btn btn-ghost" onClick={onSync}>
                Sincronizza stats (demo API)
              </button>
            </div>
            {syncMsg && <p className="tiny muted" style={{ marginBottom: 10 }}>{syncMsg}</p>}
            <div className="social-conn-grid">
              {(Object.keys(PLATFORM_LABEL) as PlatformId[]).map((p) => {
                const m = personal.metrics[p]
                const c = personal.connections[p]
                return (
                  <div key={p} className="social-conn-card">
                    <strong>{PLATFORM_LABEL[p]}</strong>
                    <span className={`status-pill ${c.status === 'disconnected' ? 'revision' : 'ready'}`}>
                      {c.status === 'demo' ? 'Demo API' : c.status === 'connected' ? 'Live' : 'Off'}
                    </span>
                    <div className="tiny muted">{personal.handleHints[p]}</div>
                    <div className="personal-plat-stats">
                      <span><b>{m.views.toLocaleString('it-IT')}</b> views</span>
                      <span><b>{m.reach.toLocaleString('it-IT')}</b> reach</span>
                      <span><b>{m.comments}</b> commenti</span>
                      <span><b>{m.followers.toLocaleString('it-IT')}</b> follower</span>
                      <span className="trend-up">+{m.followerGrowth} ({m.followerGrowthPct}%)</span>
                    </div>
                    <div className="tiny muted">Sync: {formatWhen(m.lastSync)}</div>
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() =>
                        setPersonalSocialStatus(
                          p,
                          c.status === 'disconnected' ? 'demo' : 'disconnected',
                          c.status === 'disconnected' ? personal.handleHints[p] : 'Non connesso',
                        )
                      }
                    >
                      {c.status === 'disconnected' ? 'Connetti demo' : 'Disconnetti'}
                    </button>
                  </div>
                )
              })}
            </div>
          </section>
        </div>
      )}

      {personal.view === 'videos' && (
        <div className="stack-gap">
          {showForm && (
            <form className="panel pad settings-form" onSubmit={onCreate}>
              <h3>Traccia un tuo video parlato (non generato dal sistema)</h3>
              <p className="tiny muted">
                Flusso manuale in-camera (non infografica brand). Pubblicazione su IG / FB / TikTok con link rapidi.
              </p>
              <label>
                Titolo
                <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Titolo video" />
              </label>
              <label>
                Nota / argomento
                <textarea
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  required
                  rows={3}
                  placeholder="Di cosa parli in camera…"
                />
              </label>
              <label>
                Durata (s)
                <input
                  type="number"
                  min={20}
                  max={90}
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                />
              </label>
              <div className="actions-row">
                <button type="submit" className="btn btn-primary">
                  Salva nel registro personale
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setShowForm(false)}>
                  Annulla
                </button>
              </div>
            </form>
          )}

          <div className="archive-split personal-videos-split">
            <aside className="prod-queue panel" aria-label="Video personali">
              <div className="prod-queue-head">Coda personale · parlati</div>
              <div className="prod-queue-list">
                {personal.videos.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    className={`queue-item${selected?.id === v.id ? ' active' : ''}`}
                    onClick={() => setPersonalVideoId(v.id)}
                  >
                    <span className="queue-thumb personal-thumb">YOU</span>
                    <span className="queue-copy">
                      <strong>{v.title}</strong>
                      <span className={`status-pill ${v.status === 'published_manual' ? 'published' : v.status === 'ready_manual' ? 'ready' : 'in_review'}`}>
                        {STATUS_LABEL[v.status]}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </aside>

            {selected ? (
              <section className="panel pad">
                <div className="video-meta-row">
                  <span className={`status-pill ${selected.status === 'published_manual' ? 'published' : selected.status === 'ready_manual' ? 'ready' : 'in_review'}`}>
                    {STATUS_LABEL[selected.status]}
                  </span>
                  <span className="demo-chip">Personale · non brand</span>
                  <span className="tiny muted">{formatWhen(selected.createdAt)}</span>
                </div>
                <h3 style={{ marginTop: 8 }}>{selected.title}</h3>
                <p className="video-hook" style={{ marginTop: 6 }}>{selected.topicNote}</p>
                <p className="tiny muted" style={{ marginTop: 8 }}>
                  Durata {selected.durationSec}s · registrato:{' '}
                  {selected.recordedAt ? formatWhen(selected.recordedAt) : 'da registrare'}
                </p>

                <div className="actions-row" style={{ marginTop: 12 }}>
                  {selected.status === 'draft' && (
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => updatePersonalVideoStatus(selected.id, 'ready_manual')}
                    >
                      Segna pronto per pubblicazione manuale
                    </button>
                  )}
                  {selected.status !== 'published_manual' && (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => updatePersonalVideoStatus(selected.id, 'published_manual')}
                    >
                      Segna pubblicato su tutti i canali
                    </button>
                  )}
                </div>

                <div style={{ marginTop: 16 }}>
                  <p className="tiny muted" style={{ fontWeight: 650, letterSpacing: '0.05em', textTransform: 'uppercase', marginBottom: 8 }}>
                    Pubblicazione manuale · link rapidi
                  </p>
                  <div className="platform-grid compact">
                    {(Object.keys(PLATFORM_LABEL) as PlatformId[]).map((p) => (
                      <div key={p} className="platform-row compact">
                        <strong>{PLATFORM_LABEL[p]}</strong>
                        <select
                          value={selected.platforms[p].status}
                          onChange={(e) =>
                            setPersonalPlatformStatus(selected.id, p, e.target.value as PlatformStatus)
                          }
                          aria-label={`Stato ${PLATFORM_LABEL[p]}`}
                        >
                          {PLATFORM_STATUS.map((o) => (
                            <option key={o.value} value={o.value}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                        <a
                          className="btn btn-ghost btn-xs"
                          href={PUBLISH_LINKS[p]}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <ExternalLink size={12} /> Apri
                        </a>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            ) : (
              <section className="panel pad empty">Nessun video personale. Registra il primo video parlato.</section>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
