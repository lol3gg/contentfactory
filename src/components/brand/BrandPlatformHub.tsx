import { useMemo } from 'react'
import { BRANDS } from '../../data/brands'
import {
  activePlatforms,
  isBrandPaused,
  loopLabel,
  PILOT_BRAND,
  platformsLabel,
} from '../../data/loop-scope'
import { computeBestTimes, topSlotPerPlatform } from '../../lib/best-times'
import { formatWhen, isToday } from '../../lib/format'
import { videoPlatformStats } from '../../lib/analytics-engine'
import { useFactory } from '../../store/FactoryContext'
import type { BrandId, PlatformId, VideoItem } from '../../types'
import { EditorialVideoPreview } from '../videos/EditorialVideoPreview'

const BRAND_ORDER: BrandId[] = ['beauty-suite', 'manny-flow', 'devology']
const PLATFORMS: PlatformId[] = ['tiktok', 'instagram', 'facebook']
const PLATFORM_LABEL: Record<PlatformId, string> = {
  tiktok: 'TikTok',
  instagram: 'Instagram',
  facebook: 'Facebook',
}

function brandBadge(brandId: BrandId, settings: ReturnType<typeof useFactory>['state']['brandSettings'][BrandId]) {
  if (brandId === PILOT_BRAND && !isBrandPaused(settings)) {
    return { text: 'Loop pilota · 1 video/giorno · solo TikTok', kind: 'pilot' as const }
  }
  if (isBrandPaused(settings)) {
    return { text: 'In standby · 0 video/giorno', kind: 'standby' as const }
  }
  return { text: loopLabel(brandId, settings), kind: 'active' as const }
}

function platformUiStatus(
  _brandId: BrandId,
  platform: PlatformId,
  settings: ReturnType<typeof useFactory>['state']['brandSettings'][BrandId],
  connStatus: string,
): { label: string; kind: 'connected' | 'off' | 'standby' } {
  if (isBrandPaused(settings)) return { label: 'In standby', kind: 'standby' }
  if (settings.channelPrefs[platform] && connStatus === 'connected') {
    return { label: 'Connesso', kind: 'connected' }
  }
  if (settings.channelPrefs[platform] && connStatus === 'demo') {
    return { label: 'Demo', kind: 'connected' }
  }
  return { label: 'Non connesso', kind: 'off' }
}

function telegramDayStatus(
  brandId: BrandId,
  platform: PlatformId,
  videos: VideoItem[],
  telegramLog: ReturnType<typeof useFactory>['state']['telegramLog'],
  sendTime: string,
): { label: string; slot: string } {
  const todayVideos = videos.filter(
    (v) =>
      v.brandId === brandId &&
      (isToday(v.createdAt) ||
        (v.platforms[platform].datetime && isToday(v.platforms[platform].datetime!))),
  )
  const published = todayVideos.find((v) => v.platforms[platform].status === 'published')
  if (published) return { label: 'Pubblicato', slot: formatWhen(published.platforms[platform].datetime) }

  const scheduled = todayVideos.find((v) => v.platforms[platform].status === 'scheduled')
  if (scheduled) {
    return {
      label: platform === 'tiktok' ? 'Sì · solo TikTok · programmato' : 'Programmato',
      slot: formatWhen(scheduled.platforms[platform].datetime) || `Slot ~${sendTime}`,
    }
  }

  const outbound = telegramLog.find(
    (e) => e.brandId === brandId && e.direction === 'outbound' && isToday(e.at),
  )
  const inbound = telegramLog.find(
    (e) => e.brandId === brandId && e.direction === 'inbound' && isToday(e.at),
  )
  if (inbound?.action === 'si') {
    return { label: platform === 'tiktok' ? 'Confermato Sì · solo TikTok' : 'Confermato Sì', slot: `Orario loop ${sendTime}` }
  }
  if (inbound?.action === 'no') return { label: 'Rifiutato · rifacimento', slot: formatWhen(inbound.at) }
  if (outbound) return { label: 'In attesa risposta Telegram', slot: `Inviato ${formatWhen(outbound.at)}` }
  return { label: 'In attesa conferma giornaliera', slot: `Previsto ~${sendTime}` }
}

function sparkPath(values: number[]): string {
  if (!values.length) return ''
  const max = Math.max(...values, 1)
  const w = 220
  const h = 56
  return values
    .map((v, i) => {
      const x = (i / Math.max(1, values.length - 1)) * w
      const y = h - (v / max) * (h - 6) - 3
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
    })
    .join(' ')
}

export function BrandPlatformHub() {
  const {
    state,
    setActiveBrand,
    setActivePlatform,
    setActiveTab,
    setBrandView,
  } = useFactory()
  const brandId = state.activeBrandId
  const platformId = state.activePlatformId
  const brand = BRANDS[brandId]
  const settings = state.brandSettings[brandId]
  const paused = isBrandPaused(settings)

  const brandVideos = useMemo(
    () => state.videos.filter((v) => v.brandId === brandId),
    [state.videos, brandId],
  )

  const platformVideos = useMemo(() => {
    if (!platformId) return []
    return [...brandVideos]
      .filter((v) => {
        const st = v.platforms[platformId].status
        return st === 'published' || st === 'scheduled' || v.status === 'published' || v.status === 'ready'
      })
      .sort((a, b) => {
        const da = a.platforms[platformId].datetime || a.createdAt
        const db = b.platforms[platformId].datetime || b.createdAt
        return db.localeCompare(da)
      })
  }, [brandVideos, platformId])

  const pastVideos = useMemo(() => {
    return [...brandVideos]
      .filter((v) => v.status === 'published' || Object.values(v.platforms).some((p) => p.status === 'published'))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }, [brandVideos])

  const bestSlot = useMemo(() => {
    if (!platformId) return null
    return topSlotPerPlatform(computeBestTimes(brandId, state.videos))[platformId]
  }, [brandId, platformId, state.videos])

  const analytics = useMemo(() => {
    if (!platformId) return null
    const rows = brandVideos.filter((v) => v.analytics.views.value > 0).map((v) => videoPlatformStats(v)[platformId])
    const n = Math.max(1, rows.length)
    const viewsSeries = brandVideos
      .filter((v) => v.analytics.views.value > 0)
      .slice(0, 8)
      .reverse()
      .map((v) => videoPlatformStats(v)[platformId].views)
    return {
      views: Math.round(rows.reduce((a, r) => a + r.views, 0) / n),
      likes: Math.round((rows.reduce((a, r) => a + r.views, 0) / n) * 0.045),
      comments: Math.round(
        brandVideos.reduce((a, v) => a + v.analytics.commentCount, 0) / Math.max(1, brandVideos.length),
      ),
      shares: Math.round(
        brandVideos.reduce((a, v) => a + v.analytics.shares.value, 0) / Math.max(1, brandVideos.length),
      ),
      followerGrowth: Math.round(rows.reduce((a, r) => a + r.followerGrowth, 0) / n),
      viewsSeries: viewsSeries.length ? viewsSeries : [0, 0, 0, 0],
      demo: true,
    }
  }, [brandVideos, platformId])

  const tgStatus =
    platformId &&
    telegramDayStatus(
      brandId,
      platformId,
      brandVideos,
      state.telegramLog,
      state.connections.telegram.sendTime,
    )

  const platConn = platformId ? state.socialConnections[brandId][platformId] : null
  const platUi = platformId
    ? platformUiStatus(brandId, platformId, settings, platConn?.status ?? 'disconnected')
    : null

  return (
    <div className="stack-gap brand-hub">
      <div className="brand-hub-cards" role="list">
        {BRAND_ORDER.map((id) => {
          const b = BRANDS[id]
          const s = state.brandSettings[id]
          const count = state.videos.filter((v) => v.brandId === id).length
          const badge = brandBadge(id, s)
          const selected = id === brandId
          return (
            <article
              key={id}
              role="listitem"
              className={`brand-hub-card${selected ? ' selected' : ''}${isBrandPaused(s) ? ' standby' : ''}`}
              style={{
                ['--hub-accent' as string]: b.accent,
                ['--hub-accent-soft' as string]: b.accentSoft,
              }}
            >
              <button type="button" className="brand-hub-card-main" onClick={() => setActiveBrand(id)}>
                <span className="brand-hub-accent" aria-hidden />
                <div className="brand-hub-card-copy">
                  <strong>{b.name}</strong>
                  <span className="tiny muted">{b.tagline}</span>
                  <span className={`brand-hub-badge ${badge.kind}`}>{badge.text}</span>
                </div>
                <div className="brand-hub-count">
                  <b>{count}</b>
                  <span className="tiny muted">video</span>
                </div>
              </button>
              <div className="brand-hub-platforms" role="group" aria-label={`Piattaforme ${b.name}`}>
                {PLATFORMS.map((p) => {
                  const ui = platformUiStatus(
                    id,
                    p,
                    s,
                    state.socialConnections[id][p].status,
                  )
                  const on = selected && platformId === p
                  return (
                    <button
                      key={p}
                      type="button"
                      className={`plat-sel ${ui.kind}${on ? ' on' : ''}`}
                      onClick={() => {
                        setActiveBrand(id)
                        setActivePlatform(p)
                      }}
                    >
                      <span>{PLATFORM_LABEL[p]}</span>
                      <em>{ui.label}</em>
                    </button>
                  )
                })}
              </div>
            </article>
          )
        })}
      </div>

      {platformId && platUi && (
        <section
          className="panel pad brand-plat-detail"
          style={{ ['--hub-accent' as string]: brand.accent }}
        >
          <div className="section-head" style={{ padding: 0, marginBottom: 12 }}>
            <div>
              <h2>
                {brand.name} · {PLATFORM_LABEL[platformId]}
              </h2>
              <p className="tiny muted">
                Vista dedicata Brand → Piattaforma · {platformsLabel(settings)} · canali attivi:{' '}
                {activePlatforms(settings).map((p) => PLATFORM_LABEL[p]).join(', ') || 'nessuno'}
              </p>
            </div>
            <span className={`conn-badge ${platUi.kind === 'connected' ? 'connected' : platUi.kind === 'standby' ? 'demo' : 'off'}`}>
              {platUi.label}
            </span>
          </div>

          {paused || platUi.kind === 'standby' ? (
            <div className="hub-empty">
              <strong>Brand in standby</strong>
              <p className="muted">0 video/giorno · riattiva il vincolo e i canali in Parametri per espandere il loop.</p>
              <button type="button" className="btn btn-primary" onClick={() => setBrandView('settings')}>
                Apri Parametri
              </button>
            </div>
          ) : platUi.kind === 'off' ? (
            <div className="hub-empty">
              <strong>{PLATFORM_LABEL[platformId]} non connesso per {brand.name}</strong>
              <p className="muted">
                Collega la piattaforma in Collegamenti per pubblicare e leggere analytics live (ora: demo / off).
              </p>
              <button type="button" className="btn btn-primary" onClick={() => setActiveTab('connections')}>
                Vai a Collegamenti
              </button>
            </div>
          ) : (
            <div className="stack-gap">
              <div className="hub-tg-status">
                <div>
                  <span className="tiny muted">Stato conferma giornaliera Telegram</span>
                  <strong>{tgStatus && tgStatus.label}</strong>
                </div>
                <div>
                  <span className="tiny muted">Slot previsto</span>
                  <strong>{tgStatus && tgStatus.slot}</strong>
                </div>
                <button type="button" className="btn btn-ghost" onClick={() => setActiveTab('messenger')}>
                  Apri Telegram conferma
                </button>
              </div>

              <div className="hub-analytics">
                <div className="section-head" style={{ padding: 0, marginBottom: 8 }}>
                  <h3>Analytics · {PLATFORM_LABEL[platformId]}</h3>
                  <span className="demo-chip">Dati dimostrativi</span>
                </div>
                {analytics && (
                  <>
                    <div className="hub-kpi-grid">
                      <div className="hub-kpi"><span>Views</span><b>{analytics.views.toLocaleString('it-IT')}</b></div>
                      <div className="hub-kpi"><span>Like</span><b>{analytics.likes.toLocaleString('it-IT')}</b></div>
                      <div className="hub-kpi"><span>Commenti</span><b>{analytics.comments}</b></div>
                      <div className="hub-kpi"><span>Shares</span><b>{analytics.shares}</b></div>
                      <div className="hub-kpi"><span>Follower +</span><b>{analytics.followerGrowth}</b></div>
                    </div>
                    <svg className="hub-spark" viewBox="0 0 220 56" role="img" aria-label="Andamento views">
                      <path d={sparkPath(analytics.viewsSeries)} fill="none" stroke="var(--hub-accent)" strokeWidth="2.5" />
                    </svg>
                  </>
                )}
              </div>

              {bestSlot && (
                <div className="hub-best-time">
                  <span className="tiny muted">Miglior orario · {PLATFORM_LABEL[platformId]}</span>
                  <strong>
                    {bestSlot.window} · {bestSlot.label} (score {bestSlot.score})
                  </strong>
                  <p className="tiny muted">{bestSlot.reason}</p>
                </div>
              )}

              <div>
                <div className="section-head" style={{ padding: 0, marginBottom: 8 }}>
                  <h3>Storico video · {PLATFORM_LABEL[platformId]}</h3>
                  <span className="tiny muted">{platformVideos.length} elementi</span>
                </div>
                {platformVideos.length === 0 ? (
                  <p className="tiny muted">Nessun video ancora su questa piattaforma per {brand.name}.</p>
                ) : (
                  <div className="hub-video-grid">
                    {platformVideos.map((v) => (
                      <article key={v.id} className="hub-video-card">
                        <EditorialVideoPreview
                          title={v.title}
                          hook={v.hook}
                          coverLabel={v.coverLabel}
                          durationSec={v.durationSec}
                          accent={brand.accent}
                          compact
                        />
                        <div>
                          <strong>{v.title}</strong>
                          <p className="tiny muted">{v.hook}</p>
                          <p className="tiny muted">
                            {v.platforms[platformId].datetime
                              ? formatWhen(v.platforms[platformId].datetime)
                              : formatWhen(v.createdAt)}{' '}
                            · {v.platforms[platformId].status}
                          </p>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      <section className="panel pad hub-recap">
        <div className="section-head" style={{ padding: 0, marginBottom: 10 }}>
          <div>
            <h3>Recap video passati · {brand.name}</h3>
            <p className="tiny muted">Filtrato rigorosamente per questo brand — nessun mix con gli altri.</p>
          </div>
          <div className="recap-brand-switch" role="tablist" aria-label="Brand recap">
            {BRAND_ORDER.map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={id === brandId}
                className={id === brandId ? 'active' : ''}
                style={{ ['--hub-accent' as string]: BRANDS[id].accent }}
                onClick={() => setActiveBrand(id)}
              >
                {BRANDS[id].shortName}
              </button>
            ))}
          </div>
        </div>

        {paused && pastVideos.length === 0 ? (
          <div className="hub-empty compact">
            <strong>0 video pubblicati · brand in standby</strong>
            <p className="tiny muted">Quando riattivi {brand.name} in Parametri, lo storico apparirà qui.</p>
          </div>
        ) : pastVideos.length === 0 ? (
          <p className="tiny muted">Nessun video passato ancora per {brand.name}.</p>
        ) : (
          <div className="hub-recap-list">
            {pastVideos.map((v) => {
              const pubs = PLATFORMS.filter((p) => v.platforms[p].status === 'published')
              const stats = pubs[0] ? videoPlatformStats(v)[pubs[0]] : null
              return (
                <div key={v.id} className="hub-recap-row">
                  <span className="hub-recap-thumb" style={{ background: brand.accentSoft, color: brand.accentDark }}>
                    {v.coverLabel.slice(0, 4)}
                  </span>
                  <div className="hub-recap-body">
                    <strong>{v.title}</strong>
                    <span className="tiny muted">
                      {formatWhen(v.createdAt)} ·{' '}
                      {pubs.length ? pubs.map((p) => PLATFORM_LABEL[p]).join(', ') : '—'} · {v.status}
                    </span>
                  </div>
                  <div className="hub-recap-metrics tiny muted">
                    {stats ? (
                      <>
                        {stats.views.toLocaleString('it-IT')} views · +{stats.followerGrowth} foll.
                      </>
                    ) : (
                      '—'
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}
