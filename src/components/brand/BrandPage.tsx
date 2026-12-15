import { BRANDS } from '../../data/brands'
import { BEAUTY_COLORS } from '../../data/beauty-colors'
import { brandFeed, STATUS_LABEL } from '../../lib/brand-feed'
import { formatWhen } from '../../lib/format'
import { useVideoQueue } from '../../lib/video-queue'
import type { BrandId } from '../../types'
import { useMemo } from 'react'
import { useFactory } from '../../store/FactoryContext'
import { BrandIdeas } from './BrandIdeas'
import { BrandIdentityPanel } from './BrandIdentityPanel'
import { BrandSocialRow } from './BrandSocialRow'

function Preview({ videoUrl, thumbnailUrl, title }: { videoUrl?: string; thumbnailUrl?: string; title: string }) {
  if (videoUrl) return <video className="cf-thumb" src={`${videoUrl}#t=0.5`} muted playsInline preload="metadata" />
  if (thumbnailUrl) return <img className="cf-thumb" src={thumbnailUrl} alt="" />
  return <div className="cf-thumb cf-thumb-empty">{title.slice(0, 1)}</div>
}

function formatMetric(value: number): string {
  return value.toLocaleString('it-IT', { maximumFractionDigits: 1 })
}

export function BrandPage({ brandId }: { brandId: BrandId }) {
  const { state } = useFactory()
  const brand = BRANDS[brandId]
  const queue = useVideoQueue()
  const settings = state.brandSettings[brandId]
  const accent = settings.accentOverride || brand.accent
  const heading = brandId === 'beauty-suite' ? BEAUTY_COLORS.wordmark : '#1c1917'

  const items = useMemo(() => brandFeed(brandId, state.videos, queue), [brandId, state.videos, queue])
  const published = items.filter((item) => item.performance)

  return (
    <div
      className="cf-page cf-brand-page"
      data-brand={brandId}
      style={{
        ['--accent' as string]: accent,
        ['--accent-soft' as string]: brand.accentSoft,
        ['--brand-heading' as string]: heading,
        fontFamily: settings.fontFamily || 'DM Sans',
      }}
    >
      <header className="cf-brand-header">
        <BrandSocialRow brandId={brandId} />
      </header>

      <section className="panel cf-card">
        <h2>Video</h2>
        <ul className="cf-video-list">
          {items.map((item) => (
            <li key={item.id} className="cf-video-card">
              <Preview videoUrl={item.videoUrl} thumbnailUrl={item.thumbnailUrl} title={item.title} />
              <div>
                <strong>{item.title}</strong>
                <p className="tiny muted">{formatWhen(item.createdAt)}</p>
                <span className={`cf-pill cf-pill-${item.status}`}>{STATUS_LABEL[item.status]}</span>
              </div>
            </li>
          ))}
          {items.length === 0 && <p className="muted">Nessun video.</p>}
        </ul>
      </section>

      <BrandIdeas brandId={brandId} />

      <section className="panel cf-card">
        <h2>Performance</h2>
        {published.length === 0 ? (
          <p className="muted">Nessun video pubblicato.</p>
        ) : (
          <ul className="cf-perf-list">
            {published.map((item) => (
              <li key={item.id}>
                <strong>{item.title}</strong>
                <p>
                  {formatMetric(item.performance!.views)} visualizzazioni · {formatMetric(item.performance!.completionRate)}%
                  completamenti · {formatMetric(item.performance!.shares)} condivisioni ·{' '}
                  {formatMetric(item.performance!.followersGained)} follower
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      <BrandIdentityPanel brandId={brandId} />
    </div>
  )
}
