import { ArrowRight, LayoutDashboard } from 'lucide-react'
import { BRANDS } from '../../data/brands'
import { formatWhen } from '../../lib/format'
import { useVideoQueue } from '../../lib/video-queue'
import type { BrandId, VideoItem } from '../../types'
import { useFactory } from '../../store/FactoryContext'
import { SystemStatusBar } from './SystemStatusBar'

const BRAND_ORDER: BrandId[] = ['beauty-suite', 'manny-flow', 'devology']

function videoStatusLabel(v: VideoItem): string {
  if (v.status === 'published') return 'pubblicato'
  if (v.status === 'ready') return 'approvato'
  if (v.status === 'revision') return 'annullato'
  if (v.status === 'in_production' || v.status === 'in_review') return 'in coda'
  return 'in coda'
}

export function GlobalDashboard() {
  const { state, setActiveTab } = useFactory()
  const queue = useVideoQueue()

  return (
    <div className="cf-page">
      <section className="cf-hero panel pad">
        <div className="cf-hero-row">
          <LayoutDashboard size={28} strokeWidth={1.5} aria-hidden />
          <div>
            <h2>Panoramica</h2>
            <p className="muted">Stato di tutti i brand · approvazioni solo su Telegram</p>
          </div>
        </div>
      </section>

      <SystemStatusBar />

      <div className="cf-dash-grid">
        {BRAND_ORDER.map((id) => {
          const brand = BRANDS[id]
          const videos = state.videos.filter((v) => v.brandId === id)
          const inQueue = videos.filter((v) => ['in_production', 'in_review'].includes(v.status)).length
          const approved = videos.filter((v) => v.status === 'ready').length
          const published = videos.filter((v) => v.status === 'published').length
          const ideas = state.ideaChats[id]?.length ?? 0
          const brandQueue = queue.filter((q) => q.brandId === id && q.status === 'In coda').length
          const latest = videos
            .slice()
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]

          return (
            <article key={id} className="cf-brand-card panel pad" style={{ borderTopColor: brand.accent }}>
              <header className="cf-brand-card-head">
                <h3>{brand.name}</h3>
                <span className="tiny muted">{brand.tagline}</span>
              </header>
              <dl className="cf-stats">
                <div>
                  <dt>In coda</dt>
                  <dd>{inQueue + brandQueue}</dd>
                </div>
                <div>
                  <dt>Approvati</dt>
                  <dd>{approved}</dd>
                </div>
                <div>
                  <dt>Pubblicati</dt>
                  <dd>{published}</dd>
                </div>
                <div>
                  <dt>Idee</dt>
                  <dd>{ideas}</dd>
                </div>
              </dl>
              {latest && (
                <p className="tiny muted cf-latest">
                  Ultimo: «{latest.title}» · {videoStatusLabel(latest)} · {formatWhen(latest.createdAt)}
                </p>
              )}
              <button type="button" className="btn btn-ghost cf-open-brand" onClick={() => setActiveTab(id)}>
                Apri brand <ArrowRight size={16} />
              </button>
            </article>
          )
        })}
      </div>
    </div>
  )
}