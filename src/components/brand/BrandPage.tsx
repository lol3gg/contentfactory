import { BRANDS } from '../../data/brands'
import { formatWhen } from '../../lib/format'
import { syncQueueWithVideos, useVideoQueue, type QueuedVideo } from '../../lib/video-queue'
import type { BrandId, VideoItem } from '../../types'
import { useEffect, useMemo } from 'react'
import { IdeaChat } from '../ideas/IdeaChat'
import { useFactory } from '../../store/FactoryContext'
import { BrandIdentityPanel } from './BrandIdentityPanel'
import { BrandSocialRow } from './BrandSocialRow'

function mapVideoStatus(v: VideoItem): string {
  if (v.status === 'published') return 'pubblicato'
  if (v.status === 'ready') return 'approvato'
  if (v.status === 'revision') return 'annullato'
  return 'in coda'
}

function mapQueueStatus(q: QueuedVideo): string {
  if (q.status === 'Pubblicato') return 'pubblicato'
  if (q.status === 'Scartato') return 'annullato'
  if (q.status === 'Programmato') return 'approvato'
  return 'in coda'
}

function Preview({ item }: { item: { videoUrl?: string; title: string } }) {
  if (item.videoUrl) {
    return <video className="cf-thumb" src={item.videoUrl + '#t=0.5'} muted playsInline preload="metadata" />
  }
  return <div className="cf-thumb cf-thumb-empty">{item.title.slice(0, 2)}</div>
}

export function BrandPage({ brandId }: { brandId: BrandId }) {
  const { state } = useFactory()
  const brand = BRANDS[brandId]
  const queue = useVideoQueue()
  const settings = state.brandSettings[brandId]
  const accent = settings.accentOverride || brand.accent

  useEffect(() => {
    syncQueueWithVideos(state.videos)
  }, [state.videos])

  const factoryVideos = useMemo(
    () =>
      state.videos
        .filter((v) => v.brandId === brandId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [state.videos, brandId],
  )

  const queued = useMemo(
    () => queue.filter((q) => q.brandId === brandId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [queue, brandId],
  )

  return (
    <div className="cf-page cf-brand-page" style={{ ['--accent' as string]: accent, fontFamily: settings.fontFamily }}>
      <header className="cf-brand-header">
        <h2>{brand.name}</h2>
        <BrandSocialRow brandId={brandId} />
      </header>

      <div className="cf-brand-layout">
        <section className="panel pad">
          <h3>Video in coda</h3>
          <p className="muted tiny">Stato aggiornato · conferma solo su Telegram</p>
          <ul className="cf-video-list">
            {factoryVideos.map((v) => (
              <li key={v.id} className="cf-video-card">
                <Preview item={v} />
                <div>
                  <strong>{v.title}</strong>
                  <p className="tiny muted">{formatWhen(v.createdAt)}</p>
                  <span className={`cf-pill cf-pill-${mapVideoStatus(v)}`}>{mapVideoStatus(v)}</span>
                </div>
              </li>
            ))}
            {queued.map((q) => (
              <li key={q.id} className="cf-video-card">
                <Preview item={q} />
                <div>
                  <strong>{q.title}</strong>
                  <p className="tiny muted">{formatWhen(q.createdAt)}</p>
                  <span className={`cf-pill cf-pill-${mapQueueStatus(q)}`}>{mapQueueStatus(q)}</span>
                </div>
              </li>
            ))}
            {factoryVideos.length === 0 && queued.length === 0 && (
              <p className="muted">Nessun video in coda per questo brand.</p>
            )}
          </ul>
        </section>

        <section className="panel pad">
          <h3>Idee</h3>
          <IdeaChat brandId={brandId} />
        </section>

        <BrandIdentityPanel brandId={brandId} />
      </div>
    </div>
  )
}