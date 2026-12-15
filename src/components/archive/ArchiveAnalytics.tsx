import { useMemo, useState } from 'react'
import { MessageCircle } from 'lucide-react'
import { AGENT_PROFILES } from '../../data/agents'
import { BRANDS } from '../../data/brands'
import { formatDuration, formatWhen } from '../../lib/format'
import { useFactory } from '../../store/FactoryContext'
import type { BrandId, MetricPoint, VideoItem } from '../../types'
import { EditorialVideoPreview } from '../videos/EditorialVideoPreview'

const STATUS_LABEL: Record<VideoItem['status'], string> = {
  in_production: 'In produzione',
  in_review: 'In revisione',
  revision: 'In rifacimento',
  ready: 'Approvato',
  published: 'Pubblicato',
}

const PLATFORM_LABEL = { instagram: 'IG', tiktok: 'TikTok', facebook: 'FB' } as const
const PLATFORM_STATUS = { to_publish: 'Da pubblicare', scheduled: 'Programmato', published: 'Pubblicato' } as const

interface Props {
  brandId: BrandId
}

function fmtMetric(m: MetricPoint) {
  const v = m.value.toLocaleString('it-IT')
  return m.unit ? `${v}${m.unit === '%' ? '%' : m.unit}` : v
}

export function ArchiveAnalytics({ brandId }: Props) {
  const { state, setArchiveVideoId } = useFactory()
  const brand = BRANDS[brandId]
  const [showAll, setShowAll] = useState(false)

  const own = useMemo(
    () =>
      state.videos
        .filter((v) => v.brandId === brandId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [state.videos, brandId],
  )
  const archived = own.filter((v) => v.status === 'ready' || v.status === 'published')
  const focused = own.find((v) => v.id === state.archiveVideoId) ?? null
  const list = showAll || (focused && !archived.includes(focused)) ? own : archived
  const selected = focused ?? archived[0] ?? own[0] ?? null

  const fmt = (n: number) => n.toLocaleString('it-IT')

  return (
    <div
      className="archive-grid"
      style={{ ['--accent' as string]: brand.accent, ['--accent-dark' as string]: brand.accentDark, ['--accent-soft' as string]: brand.accentSoft }}
    >
      <section className="panel archive-list">
        <div className="section-head queue-head">
          <h2>Archivio · {brand.name}</h2>
          <div className="view-toggle small">
            <button type="button" className={!showAll ? 'active' : ''} onClick={() => setShowAll(false)}>
              Approvati / pubblicati ({archived.length})
            </button>
            <button type="button" className={showAll ? 'active' : ''} onClick={() => setShowAll(true)}>
              Tutti ({own.length})
            </button>
          </div>
        </div>
        <div className="archive-items">
          {list.length === 0 && <div className="empty">Nessun video archiviato per {brand.name}.</div>}
          {list.map((v) => (
            <button
              key={v.id}
              type="button"
              className={`archive-item${selected?.id === v.id ? ' active' : ''}`}
              onClick={() => setArchiveVideoId(v.id)}
            >
              <span className="archive-thumb cover-9x16" style={{ ['--card-accent' as string]: brand.accent }}>
                <span className="stamp">{v.coverLabel}</span>
              </span>
              <span className="archive-item-body">
                <strong>{v.title}</strong>
                <span className="tiny muted">{formatDuration(v.durationSec)} · {formatWhen(v.createdAt)}</span>
                <span className="archive-item-meta">
                  <span className={`status-pill ${v.status}`}>{STATUS_LABEL[v.status]}</span>
                  <span className="tiny muted"><MessageCircle size={12} /> {v.analytics.commentCount}</span>
                  <span className="tiny muted">{fmt(v.analytics.views.value)} views</span>
                </span>
              </span>
            </button>
          ))}
        </div>
      </section>

      <section className="panel archive-detail">
        {selected ? (
          <>
            <div className="archive-detail-head">
              <EditorialVideoPreview
                className="archive-cover"
                title={selected.title}
                hook={selected.hook}
                coverLabel={selected.coverLabel}
                durationSec={selected.durationSec}
                accent={brand.accent}
              />
              <div className="archive-detail-title">
                <div className="video-meta-row">
                  <span className={`status-pill ${selected.status}`}>{STATUS_LABEL[selected.status]}</span>
                  <span className="status-pill" style={{ background: brand.accentSoft, color: brand.accentDark }}>{brand.name}</span>
                  <span className="demo-chip">Dati analitici demo</span>
                </div>
                <h3>{selected.title}</h3>
                <p className="video-hook">{selected.hook}</p>
                <div className="archive-platforms">
                  {(Object.keys(PLATFORM_LABEL) as (keyof typeof PLATFORM_LABEL)[]).map((p) => (
                    <span key={p} className={`platform-chip ${selected.platforms[p].status}`}>
                      {PLATFORM_LABEL[p]} · {PLATFORM_STATUS[selected.platforms[p].status]}
                    </span>
                  ))}
                </div>

                <div className="origin-box">
                  <strong>Origine / ideazione</strong>
                  <p><b>Ideato da:</b> {AGENT_PROFILES[selected.agentId]?.name ?? selected.agentId} <span className="muted">(direzione: Grok Bot Master)</span></p>
                  <p><b>Angolo:</b> {selected.angle} · <b>Formato:</b> {selected.format}</p>
                  <p><b>Problema B2B:</b> {selected.problemB2B}</p>
                  <p><b>Motivazione:</b> {selected.whyCreated}</p>
                  {selected.revisions.length > 0 && (
                    <p><b>Revisioni richieste:</b> {selected.revisions.length} — ultima: {selected.revisions[0].note}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="analytics-block">
              <div className="analytics-title">
                <strong>Routine analitica completa dell’app</strong>
                <span className="demo-chip">Placeholder demo</span>
              </div>
              <div className="metrics-grid">
                {([
                  selected.analytics.views,
                  selected.analytics.watchTimeSec,
                  selected.analytics.completionRate,
                  selected.analytics.saves,
                  selected.analytics.profileCtr,
                  selected.analytics.shares,
                  selected.analytics.b2bClicks,
                ] as MetricPoint[]).map((mp) => (
                  <div className="metric" key={mp.label}>
                    <span>{mp.label}</span>
                    <b>{fmtMetric(mp)}</b>
                    <small className={mp.deltaPct >= 0 ? 'trend-up' : 'trend-down'}>
                      {mp.deltaPct > 0 ? '+' : ''}{mp.deltaPct}% vs media {brand.name}
                    </small>
                  </div>
                ))}
                <div className="metric">
                  <span>Commenti</span>
                  <b>{selected.analytics.commentCount}</b>
                  <small className="muted">di cui {selected.analytics.comments.filter((c) => c.isB2BQuestion).length} domande B2B</small>
                </div>
              </div>
            </div>

            <div className="comments-block">
              <div className="analytics-title">
                <strong>Commenti</strong>
                <span className="comments-count"><MessageCircle size={14} /> {selected.analytics.commentCount}</span>
                <span className="demo-chip">Demo</span>
              </div>
              <div className="comments-list">
                {selected.analytics.comments.length === 0 && (
                  <div className="comment-row muted">Nessun commento registrato (video non ancora pubblicato).</div>
                )}
                {selected.analytics.comments.map((c) => (
                  <div key={c.id} className={`comment-row${c.isB2BQuestion ? ' lead' : ''}`}>
                    <b>{c.author}</b>
                    <span>{c.text}</span>
                    <span className="tiny muted">{formatWhen(c.at)}</span>
                    {c.isB2BQuestion && <span className="lead-chip">Lead B2B</span>}
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="empty">Seleziona un video dall’archivio.</div>
        )}
      </section>
    </div>
  )
}
