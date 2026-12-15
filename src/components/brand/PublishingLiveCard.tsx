import { useEffect, useState } from 'react'
import {
  BEAUTY_TIKTOK_ACCOUNT,
  DAILY_GENERATION_DETAIL,
  DAILY_GENERATION_STATUS,
  isBrandPaused,
} from '../../data/loop-scope'
import { useFactory } from '../../store/FactoryContext'
import type { VideoItem } from '../../types'

export type PublishingStatus = 'scheduled' | 'publishing' | 'published' | 'canceled'

/** Override locale del solo pannello (usato solo se FactoryContext non espone una funzione di annullamento). */
const LOCAL_KEY = 'cf-publishing-live-beauty-suite'

type Loose = Record<string, unknown>

function norm(raw: unknown): PublishingStatus | null {
  if (typeof raw !== 'string') return null
  const s = raw.toLowerCase()
  if (s === 'canceled' || s === 'cancelled' || s === 'annullato') return 'canceled'
  if (s === 'publishing' || s === 'uploading' || s === 'in_pubblicazione') return 'publishing'
  if (s === 'published' || s === 'publish_now' || s === 'pubblicato') return 'published'
  if (s === 'scheduled' || s === 'programmato') return 'scheduled'
  return null
}

function readLocal(): PublishingStatus | null {
  try {
    return norm(localStorage.getItem(LOCAL_KEY))
  } catch {
    return null
  }
}

function slotFromIso(iso: string | null | undefined): { label: string; time: string } | null {
  if (!iso) return null
  const dt = new Date(iso)
  if (Number.isNaN(dt.getTime())) return null
  const time = dt.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' })
  const sameDay = dt.toDateString() === new Date().toDateString()
  const day = sameDay ? 'Oggi' : dt.toLocaleDateString('it-IT', { day: '2-digit', month: 'short', timeZone: 'Europe/Rome' })
  return { label: day + ' · ' + time + ' CET', time }
}

function findCancelFn(ctx: unknown): ((id?: string) => unknown) | null {
  const c = ctx as Loose
  for (const name of ['cancelScheduledPublication', 'cancelPublication', 'cancelTikTokSchedule', 'cancelScheduledPublish', 'telegramCancelPublication']) {
    if (typeof c[name] === 'function') return c[name] as (id?: string) => unknown
  }
  return null
}

export function PublishingLiveCard() {
  const factory = useFactory()
  const { state } = factory
  const [local, setLocal] = useState<PublishingStatus | null>(readLocal)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [, setTick] = useState(0)

  // Aggiornamento live: altre schede/listener che scrivono lo stato, e controllo periodico dell'orario.
  useEffect(() => {
    const onStorage = () => setLocal(readLocal())
    window.addEventListener('storage', onStorage)
    const t = window.setInterval(() => setTick((n) => n + 1), 30000)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.clearInterval(t)
    }
  }, [])

  const paused = isBrandPaused(state.brandSettings['beauty-suite'])
  const own = state.videos.filter((v) => v.brandId === 'beauty-suite')
  // Solo video davvero programmati/pubblicati (anche annullati): nessun fallback fisso, 0 video = stato vuoto.
  const video: VideoItem | undefined = own
    .filter((v) => v.tiktokSchedule || v.platforms.tiktok.status === 'scheduled' || v.platforms.tiktok.status === 'published')
    .sort((x, y) => (y.tiktokSchedule?.createdAt ?? y.createdAt).localeCompare(x.tiktokSchedule?.createdAt ?? x.createdAt))[0]
  if (!video) {
    return (
      <section className="pub-live" aria-label="In pubblicazione">
        <div className={'pub-loop' + (paused ? '' : ' on')}>
          <span className="pub-loop-dot" aria-hidden="true" />
          <strong>Loop giornaliero · 1 video/giorno · solo TikTok</strong>
          <span className="pub-loop-state">{paused ? 'Fermo' : 'Attivo'}</span>
          <span className="pub-loop-step">{paused ? 'Loop in standby' : 'In attesa di un video dalla coda · conferma di Nicola su Telegram'}</span>
          <span className="pub-loop-next">—</span>
        <span className="pub-gen-schedule">
          {DAILY_GENERATION_STATUS} · {DAILY_GENERATION_DETAIL}
        </span>
        </div>
        <div className="pub-live-head">
          <h4>In pubblicazione</h4>
        </div>
        <p className="bd-empty">Nessun video in pubblicazione</p>
      </section>
    )
  }
  const sched = video?.tiktokSchedule
  const vLoose = (video ?? {}) as unknown as Loose
  const sLoose = (sched ?? {}) as unknown as Loose
  const stLoose = state as unknown as Loose

  // Stato esplicito dall'app (se un campo di stato pubblicazione esiste), altrimenti derivato, altrimenti voce reale Telegram.
  const explicit =
    norm(sLoose.status) ??
    norm(sLoose.publishStatus) ??
    norm(vLoose.publishStatus) ??
    norm(vLoose.publicationStatus) ??
    norm(stLoose.beautyPublishStatus) ??
    norm(stLoose.publishingStatus)
  const logCanceled = state.telegramLog.some(
    (e) => e.brandId === 'beauty-suite' && e.videoId === video.id && /pubblicazione annullata|annullat[oa] prima/i.test(e.text),
  )
  let derived: PublishingStatus | null = null
  if (video) {
    if (video.status === 'published' || video.platforms.tiktok.status === 'published') derived = 'published'
    else if (sched || video.platforms.tiktok.status === 'scheduled') derived = 'scheduled'
  }
  const status: PublishingStatus = logCanceled
    ? 'canceled'
    : (explicit ?? (derived === 'published' ? 'published' : (local ?? derived ?? 'scheduled')))

  const dynamicSlot = slotFromIso(sched?.scheduledAt ?? video?.platforms.tiktok.datetime)
  const useDynamic = Boolean(sched && dynamicSlot)
  const slot = useDynamic && dynamicSlot ? dynamicSlot : (dynamicSlot ?? { label: 'Orario da definire', time: '—' })
  const cover = sched?.coverDataUrl
  const caption = sched?.caption || video.platforms.tiktok.caption || ''
  const hashtags = sched?.hashtags ?? []
  const account = sched?.account || BEAUTY_TIKTOK_ACCOUNT
  const title = video.title
  const formatLabel = Math.round(video.durationSec) + ' s · 1080×1920 verticale'

  const badge: Record<PublishingStatus, string> = {
    scheduled: 'Programmato · ' + slot.time + ' CET',
    publishing: 'In pubblicazione…',
    published: 'Pubblicato',
    canceled: 'Annullato',
  }

  const pendingConfirm = Boolean(state.pendingTelegramVideoId && own.some((v) => v.id === state.pendingTelegramVideoId))
  const pendingPlatform = Boolean(state.telegramPlatformPendingId && own.some((v) => v.id === state.telegramPlatformPendingId))
  const pendingTiming = Boolean(state.telegramTimingPendingId && own.some((v) => v.id === state.telegramTimingPendingId))
  let step: string
  if (paused) step = 'Loop in standby'
  else if (status === 'canceled') step = 'Pubblicazione annullata'
  else if (status === 'published') step = 'Video pubblicato su TikTok ' + account
  else if (status === 'publishing') step = 'Pubblicazione in corso su TikTok'
  else if (pendingTiming) step = 'Step 2b · TikTok scelto, in attesa scelta orario'
  else if (pendingPlatform) step = 'Step 2 · in attesa scelta piattaforma'
  else if (pendingConfirm) step = 'Step 1 · in attesa conferma Sì / No su Telegram'
  else step = 'Video confermato · In attesa di uscita alle ' + slot.time + ' CET'
  const nextRun = paused
    ? '—'
    : status === 'scheduled' || status === 'publishing'
      ? 'Prossima uscita: ' + slot.label
      : 'Prossimo ciclo: domani · nuovo video del giorno'
  const loopActive = !paused && status !== 'canceled'

  const cancelFn = findCancelFn(factory)
  const doCancel = async () => {
    if (cancelFn) {
      try {
        await cancelFn(video?.id)
      } catch {
        /* lo stato del contesto resta la fonte di verità */
      }
    } else {
      try {
        localStorage.setItem(LOCAL_KEY, 'canceled')
      } catch {
        /* storage non disponibile */
      }
      setLocal('canceled')
    }
    setConfirmCancel(false)
  }

  return (
    <section className="pub-live" aria-label="In pubblicazione">
      <div className={'pub-loop' + (loopActive ? ' on' : '')}>
        <span className="pub-loop-dot" aria-hidden="true" />
        <strong>Loop giornaliero · 1 video/giorno · solo TikTok</strong>
        <span className="pub-loop-state">{loopActive ? 'Attivo' : 'Fermo'}</span>
        <span className="pub-loop-step">{step}</span>
        <span className="pub-loop-next">{nextRun}</span>
        <span className="pub-gen-schedule">
          {DAILY_GENERATION_STATUS} · {DAILY_GENERATION_DETAIL}
        </span>
      </div>

      <div className="pub-live-head">
        <h4>In pubblicazione</h4>
        <span className={'pub-badge ' + status} role="status" aria-live="polite">
          {status === 'publishing' && <span className="pub-badge-dot" aria-hidden="true" />}
          {badge[status]}
        </span>
      </div>

      <div className="pub-live-body">
        {cover ? (
          <img className="pub-cover" src={cover} alt={'Cover 9:16 · ' + title} />
        ) : (
          <video className="pub-cover" src={(video.videoUrl ?? '') + '#t=1'} muted playsInline preload="metadata" />
        )}
        <div className="pub-live-info">
          <strong className="pub-title">{title}</strong>
          <dl className="pub-meta">
            <div><dt>Piattaforma</dt><dd>TikTok · {account}</dd></div>
            <div><dt>Orario</dt><dd>{status === 'published' && sched?.timing === 'now' ? 'Pubblicato subito' : slot.label}</dd></div>
            <div><dt>Formato</dt><dd>{formatLabel}</dd></div>
            <div><dt>File</dt><dd>{video.videoUrl ?? '—'}</dd></div>
          </dl>
          <p className="pub-caption-label">Caption</p>
          <p className="pub-caption">{caption}</p>
          <div className="pub-tags">
            {hashtags.map((h) => (
              <span key={h}>{h}</span>
            ))}
          </div>
          {status === 'scheduled' && (
            <div className="pub-actions">
              {confirmCancel ? (
                <>
                  <span className="pub-confirm">Annullare la pubblicazione delle {slot.time}?</span>
                  <button type="button" className="pub-cancel" onClick={doCancel}>Sì, annulla</button>
                  <button type="button" className="pub-keep" onClick={() => setConfirmCancel(false)}>No, mantieni</button>
                </>
              ) : (
                <button type="button" className="pub-cancel" onClick={() => setConfirmCancel(true)}>Annulla pubblicazione</button>
              )}
            </div>
          )}
          {status === 'canceled' && <p className="pub-note">Pubblicazione annullata prima dell’uscita: il video non verrà pubblicato su TikTok.</p>}
        </div>
      </div>
    </section>
  )
}
