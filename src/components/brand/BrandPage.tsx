import { useMemo } from 'react'
import { BRANDS } from '../../data/brands'
import { BEAUTY_COLORS } from '../../data/beauty-colors'
import { pickAvatarInsert } from '../../lib/avatar-insert'
import { brandFeed, STATUS_LABEL } from '../../lib/brand-feed'
import { buildCoverage, unpublishedIdeas } from '../../lib/idea-coverage'
import { formatWhen } from '../../lib/format'
import { rollupBrand, trendSeries, videoCompletion, videoLikes, videoTrend, videoViews } from '../../lib/metrics'
import { suggestionLines } from '../../lib/suggestions'
import { useVideoQueue } from '../../lib/video-queue'
import type { BrandId, VideoItem } from '../../types'
import { useFactory } from '../../store/FactoryContext'
import { Sparkline } from '../dashboard/Sparkline'
import { BrandIdentityReadonly } from './BrandIdentityReadonly'
import { BrandSocialRow } from './BrandSocialRow'

function fmt(n: number): string {
  return n.toLocaleString('it-IT', { maximumFractionDigits: 1 })
}

function Preview({ video }: { video: { videoUrl?: string; title: string; thumbnailUrl?: string } }) {
  if (video.videoUrl) return <video className="cf-thumb" src={`${video.videoUrl}#t=0.5`} muted playsInline preload="metadata" />
  if (video.thumbnailUrl) return <img className="cf-thumb" src={video.thumbnailUrl} alt="" />
  return <div className="cf-thumb cf-thumb-empty">{video.title.slice(0, 1)}</div>
}

export function BrandPage({ brandId }: { brandId: BrandId }) {
  const { state } = useFactory()
  const queue = useVideoQueue()
  const brand = BRANDS[brandId]
  const accent = state.brandSettings[brandId]?.accentOverride || brand.accent
  const heading = brandId === 'beauty-suite' ? BEAUTY_COLORS.wordmark : '#1c1917'
  const roll = rollupBrand(state.videos, brandId)
  const published = state.videos.filter((video) => video.brandId === brandId && video.status === 'published')
  const items = useMemo(() => brandFeed(brandId, state.videos, queue), [brandId, state.videos, queue])
  const queued = items.filter((item) => item.status !== 'pubblicato')
  const coverage = buildCoverage(unpublishedIdeas(brandId, state, queue))
  const proposals = (state.proposals ?? []).filter((proposal) => proposal.brandId === brandId)
  const avatarInsert = pickAvatarInsert(2, (state.avatarClips ?? []).filter((clip) => clip.brandId === brandId))

  return (
    <div className="px px-brand" data-brand={brandId} style={{ ['--accent' as string]: accent, ['--brand-heading' as string]: heading }}>
      <section className="px-hero px-hero-brand">
        <div>
          <p className="px-kicker">{brand.tagline}</p>
          <h2>{brand.name}</h2>
          <BrandSocialRow brandId={brandId} />
        </div>
        <dl className="px-hero-metrics">
          <div>
            <dt>Views</dt>
            <dd>{fmt(roll.views)}</dd>
          </div>
          <div>
            <dt>Mi piace</dt>
            <dd>{fmt(roll.likes)}</dd>
          </div>
          <div>
            <dt>Completamento</dt>
            <dd>{roll.published ? `${roll.completion.toFixed(0)}%` : '—'}</dd>
          </div>
        </dl>
      </section>

      <BrandIdentityReadonly brandId={brandId} />

      <section className="px-panel">
        {avatarInsert && (
          <p className="px-note">Montaggio: ogni 3 video entra «{avatarInsert.title}» ({avatarInsert.durationSec}s, crossfade).</p>
        )}
        <header className="px-section-head">
          <h3>Video pubblicati</h3>
          <Sparkline values={trendSeries(roll.views, roll.trend)} color={accent} />
        </header>
        {published.length === 0 ? (
          <p className="px-empty">Nessun video pubblicato.</p>
        ) : (
          <ul className="px-videos">
            {published.map((video) => (
              <PublishedCard key={video.id} video={video} />
            ))}
          </ul>
        )}
      </section>

      <section className="px-panel">
        <header className="px-section-head">
          <h3>Idee in coda</h3>
          <p>
            {coverage.total} idee · {coverage.daysCovered}/4 giorni
          </p>
        </header>
        {(coverage.warnCount || coverage.warnDays) && (
          <p className="px-warn" role="status">
            {coverage.warnCount ? 'Meno di 10 idee pronte. ' : ''}
            {coverage.warnDays ? 'La copertura è sotto i 4 giorni.' : ''}
          </p>
        )}
        <div className="px-days">
          {coverage.days.map((day) => (
            <article key={day.day}>
              <h4>{day.label}</h4>
              {day.ideas.length === 0 ? <p>Vuoto</p> : day.ideas.map((idea) => <p key={idea.id}>{idea.title}</p>)}
            </article>
          ))}
        </div>
        {queued.length > 0 && (
          <ul className="px-queue">
            {queued.map((item) => (
              <li key={item.id}>
                <Preview video={item} />
                <div>
                  <strong>{item.title}</strong>
                  <p>{formatWhen(item.createdAt)}</p>
                  <span className={`cf-pill cf-pill-${item.status}`}>{STATUS_LABEL[item.status]}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {brandId === 'beauty-suite' && (
        <section className="px-panel">
          <h3>Proposte Analytics</h3>
          <p className="px-note">Solo proposte. Nessuna pubblicazione automatica.</p>
          {proposals.length === 0 ? (
            <p className="px-empty">Nessuna proposta ancora. L’agente gira in cron quando le chiavi server sono impostate.</p>
          ) : (
            <ul className="px-proposals">
              {proposals.slice(0, 8).map((proposal) => (
                <li key={proposal.id}>
                  <strong>{proposal.videoTitle}</strong>
                  <p>{proposal.summary}</p>
                  <p className="px-note">{proposal.audience}</p>
                  <ul>
                    {proposal.changes.map((change) => (
                      <li key={change.field}>
                        <b>{change.field}:</b> {change.to} — {change.why}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  )
}

function PublishedCard({ video }: { video: VideoItem }) {
  const views = videoViews(video)
  const lines = suggestionLines({
    title: video.title,
    views,
    completion: videoCompletion(video),
    shares: video.performance?.shares ?? video.analytics?.shares?.value ?? 0,
    likes: videoLikes(video),
    format: video.format,
  })
  return (
    <li>
      <div>
        <strong>{video.title}</strong>
        <p>
          {fmt(views)} views · {fmt(videoLikes(video))} mi piace · {fmt(videoCompletion(video))}% completati · trend {videoTrend(video).toFixed(0)}%
        </p>
      </div>
      <ul>
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </li>
  )
}
