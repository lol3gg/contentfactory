import { useState } from 'react'
import { BRANDS } from '../../data/brands'
import { PublishingLiveCard } from './PublishingLiveCard'
import { VideoQueueSection } from './VideoQueueSection'
import { BrandLogo } from './BrandLogo'
import {
  BEAUTY_ACCOUNT_STATS,
  BEAUTY_TIKTOK_ACCOUNT,
  isBrandPaused,
  loopLabel,
  PILOT_BRAND,
} from '../../data/loop-scope'
import { computeBestTimes } from '../../lib/best-times'
import { formatWhen } from '../../lib/format'
import { getAllTelegramBrandBots } from '../../lib/telegram-env'
import { useFactory } from '../../store/FactoryContext'
import type { BrandId, VideoItem } from '../../types'

const ORDER: BrandId[] = ['beauty-suite', 'manny-flow', 'devology']

const STATUS_IT: Record<VideoItem['status'], string> = {
  in_production: 'In produzione',
  in_review: 'In revisione',
  revision: 'Rifacimento',
  ready: 'Pronto',
  published: 'Pubblicato',
}

/** Stato live del loop Telegram a 3 step per il brand (dallo stato reale dell'app). */
function loopStatus(state: ReturnType<typeof useFactory>['state'], brandId: BrandId): string {
  const bot = getAllTelegramBrandBots()[brandId].username
  if (isBrandPaused(state.brandSettings[brandId])) return bot + ': standby · 0 video/giorno · espansione futura'
  const own = state.videos.filter((v) => v.brandId === brandId)
  const scheduled = own.find((v) => (v.tiktokSchedule && !v.tiktokSchedule.canceledAt) || v.platforms.tiktok.status === 'scheduled')
  const timeId = state.telegramTimingPendingId
  if (timeId && own.some((v) => v.id === timeId)) return bot + ': Step 2b · TikTok scelto, in attesa scelta orario (migliore / ora)'
  const platId = state.telegramPlatformPendingId
  if (platId && own.some((v) => v.id === platId)) return bot + ': Step 2 · in attesa scelta piattaforma ("Dove vuoi pubblicare?")'
  const pendId = state.pendingTelegramVideoId
  if (pendId && own.some((v) => v.id === pendId)) return bot + ': Step 1 · in attesa di conferma Sì / No'
  if (scheduled) {
    const when = scheduled.tiktokSchedule?.scheduledAt ?? scheduled.platforms.tiktok.datetime
    return bot + ': Step 3 · programmato su ' + BEAUTY_TIKTOK_ACCOUNT + (when ? ' · ' + formatWhen(when) : '')
  }
  return bot + ': pronto · nessuna conferma in attesa (Step 1 parte all’invio del video del giorno)'
}

function Thumb({ video }: { video: VideoItem }) {
  const cover = video.tiktokSchedule?.coverDataUrl
  if (cover) return <img className="bd-thumb" src={cover} alt={'Cover ' + video.title} />
  if (video.videoUrl)
    return <video className="bd-thumb" src={video.videoUrl + '#t=3'} muted playsInline preload="metadata" />
  return <div className="bd-thumb bd-thumb-fallback">{video.coverLabel || video.title.slice(0, 10)}</div>
}

function BrandDashboard({ brandId }: { brandId: BrandId }) {
  const { state } = useFactory()
  const brand = BRANDS[brandId]
  const paused = isBrandPaused(state.brandSettings[brandId])
  const own = state.videos.filter((v) => v.brandId === brandId)
  const slots = computeBestTimes(brandId, state.videos)
  const tiktokSlots = slots.filter((s) => s.platform === 'tiktok').slice(0, 3)
  const isBeauty = brandId === PILOT_BRAND

  return (
    <section className="panel pad brand-dash" style={{ borderTop: '4px solid ' + brand.accent }}>
      <div className="section-head" style={{ padding: 0, marginBottom: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <BrandLogo brand={brand} size={28} />
          <div>
            <h3 style={{ margin: 0 }}>Dashboard {brand.name}</h3>
            <span className="tiny muted">{paused ? 'In standby · 0 video/giorno' : loopLabel(brandId, state.brandSettings[brandId])}</span>
          </div>
        </div>
        <span className={'status-pill ' + (paused ? '' : 'ready')}>{paused ? 'Standby' : 'Attivo'}</span>
      </div>

      {isBeauty && <PublishingLiveCard />}

      {paused ? (
        <p className="bd-empty">Nessun video pubblicato · brand in standby per espansione futura · 0 video.</p>
      ) : (
        <>
          {isBeauty && (
            <div className="bd-kpis">
              <div><strong>9</strong><span>Follower</span></div>
              <div><strong>132</strong><span>Seguiti</span></div>
              <div><strong>59</strong><span>Mi piace</span></div>
              <div className="tiny muted">Account TikTok {BEAUTY_TIKTOK_ACCOUNT} · dati verificati</div>
            </div>
          )}
          {isBeauty && <VideoQueueSection />}
          <h4>Video del brand ({own.length})</h4>
          <div className="bd-videos">
            {own.map((v) => {
              const real = !v.demo && v.status === 'published'
              const a = v.analytics
              const metric = (n: number) => (real ? String(n) : '—')
              const label =
                v.status === 'published'
                  ? 'Pubblicato'
                  : v.platforms.tiktok.status === 'scheduled'
                    ? 'Programmato su TikTok'
                    : 'In attesa di pubblicazione'
              return (
                <div key={v.id} className="bd-video-row">
                  <Thumb video={v} />
                  <div className="bd-video-main">
                    <strong>{v.title}</strong>
                    <p className="tiny muted" style={{ margin: 0 }}>
                      {formatWhen(v.tiktokSchedule?.scheduledAt ?? v.platforms.tiktok.datetime ?? v.createdAt)} · {STATUS_IT[v.status]} ·{' '}
                      <span className="status-pill">{label}</span>
                    </p>
                    <div className="bd-metrics">
                      <span>Views <b>{metric(a.views.value)}</b></span>
                      <span>Mi piace <b>—</b></span>
                      <span>Commenti <b>{metric(a.commentCount)}</b></span>
                      <span>Condivisioni <b>{metric(a.shares.value)}</b></span>
                    </div>
                  </div>
                </div>
              )
            })}
            {own.length === 0 && <p className="bd-empty">Nessun video per questo brand.</p>}
          </div>
        </>
      )}

      <div className="bd-grid">
        <div className="bd-box">
          <strong>Orari migliori di pubblicazione</strong>
          {paused ? (
            <p className="tiny muted">— · In standby</p>
          ) : (
            <ul className="bd-list">
              {tiktokSlots.map((s) => (
                <li key={s.window}>
                  TikTok · {s.window}{' '}
                  <span className="tiny muted">
                    ({s.label} · {s.mode === 'data-driven' ? 'data-driven' : 'baseline / A/B'})
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="bd-box">
          <strong>Crescita follower</strong>
          {isBeauty && !paused ? (
            <p className="tiny muted">9 follower attuali su {BEAUTY_TIKTOK_ACCOUNT} · serie storica pronta dal prossimo ciclo.</p>
          ) : (
            <p className="tiny muted">0 · In standby</p>
          )}
        </div>
        <div className="bd-box">
          <strong>Stato loop giornaliero</strong>
          <p className="tiny muted">{loopStatus(state, brandId)}</p>
        </div>
      </div>
    </section>
  )
}

/** Tre grandi card brand in cima alla vista principale + dashboard dedicata del brand selezionato. */
export function BrandDashboardOverview() {
  const { state } = useFactory()
  const [selected, setSelected] = useState<BrandId>(PILOT_BRAND)

  return (
    <>
      <section className="brand-cards-3" aria-label="Brand">
        {ORDER.map((id) => {
          const brand = BRANDS[id]
          const paused = isBrandPaused(state.brandSettings[id])
          const active = selected === id
          const count = state.videos.filter((v) => v.brandId === id).length
          const dark = id === 'devology'
          return (
            <button
              key={id}
              type="button"
              className={'brand-card-lg' + (active ? ' selected' : '') + (dark ? ' dark' : '')}
              style={{ ['--bc-accent' as string]: brand.accent }}
              aria-pressed={active}
              onClick={() => setSelected(id)}
            >
              <div className="brand-card-lg-head">
                <BrandLogo brand={brand} size={34} />
                <strong>{brand.name}</strong>
              </div>
              <span className="brand-card-lg-badge">
                {paused ? 'In standby · 0 video/giorno' : 'Loop pilota · 1 video/giorno · solo TikTok'}
              </span>
              <span className="brand-card-lg-sub">
                {id === PILOT_BRAND ? BEAUTY_TIKTOK_ACCOUNT + ' · ' + BEAUTY_ACCOUNT_STATS : count + ' video · espansione futura'}
              </span>
              <span className="brand-card-lg-cta">{active ? 'Dashboard aperta' : 'Apri dashboard →'}</span>
            </button>
          )
        })}
      </section>
      <BrandDashboard brandId={selected} />
    </>
  )
}
