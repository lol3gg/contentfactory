import { useEffect, useMemo, useState } from 'react'
import { DAILY_GENERATION_DETAIL, DAILY_GENERATION_LABEL, DAILY_GENERATION_STATUS } from '../../data/loop-scope'
import { formatWhen } from '../../lib/format'
import {
  pastPublished,
  QUEUE_BOT,
  recommendNextQueuedVideo,
  sendQueueRecommendation,
  syncQueueWithVideos,
  useVideoQueue,
  type QueuedVideo,
} from '../../lib/video-queue'
import { useFactory } from '../../store/FactoryContext'

const STATUS_CLASS: Record<QueuedVideo['status'], string> = {
  'In coda': 'queued',
  'Consigliato su Telegram': 'recommended',
  Programmato: 'scheduled',
  Pubblicato: 'published',
  Scartato: 'discarded',
}

function QueueThumb({ item }: { item: QueuedVideo }) {
  if (item.thumbnailUrl) return <img className="bd-thumb" src={item.thumbnailUrl} alt={'Anteprima ' + item.title} />
  if (item.videoUrl) return <video className="bd-thumb" src={item.videoUrl + '#t=1'} muted playsInline preload="metadata" />
  return <div className="bd-thumb bd-thumb-fallback">{item.title.slice(0, 10)}</div>
}

/** Sezione "In coda" della dashboard Beauty Suite: video generati in attesa + consiglio del bot (mai pubblicazione automatica). */
export function VideoQueueSection() {
  const { state } = useFactory()
  const queue = useVideoQueue()
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)

  // I video generati (agente Beauty Suite o manuale) entrano in coda e ne seguono lo stato.
  useEffect(() => {
    syncQueueWithVideos(state.videos)
  }, [state.videos])

  const items = useMemo(
    () =>
      queue
        .filter((q) => q.brandId === 'beauty-suite')
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [queue],
  )
  const waiting = items.filter((q) => q.status === 'In coda' || q.status === 'Consigliato su Telegram')
  const rec = useMemo(
    () => recommendNextQueuedVideo(waiting, pastPublished(state.videos)),
    [waiting, state.videos],
  )

  const ask = async () => {
    if (!rec) return
    setBusy(true)
    setNote(null)
    try {
      const res = await sendQueueRecommendation(rec)
      setNote(res.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="vq" aria-label="In coda">
      <div className="vq-head">
        <h4>In coda ({waiting.length})</h4>
        <span className="tiny muted">Nessuna pubblicazione automatica: conferma sempre Nicola</span>
      </div>

      <p className="vq-schedule tiny">
        <b>{DAILY_GENERATION_STATUS}</b> · {DAILY_GENERATION_LABEL}. {DAILY_GENERATION_DETAIL}
      </p>

      {items.length === 0 ? (
        <p className="bd-empty">Nessun video in coda · i nuovi video generati appariranno qui</p>
      ) : (
        <div className="bd-videos">
          {items.map((q) => (
            <div key={q.id} className="bd-video-row">
              <QueueThumb item={q} />
              <div className="bd-video-main">
                <strong>{q.title}</strong>
                <p className="tiny muted" style={{ margin: 0 }}>
                  {formatWhen(q.createdAt)} · <span className={'vq-badge ' + STATUS_CLASS[q.status]}>{q.status}</span>
                </p>
                <p className="tiny" style={{ margin: '2px 0 0' }}>{q.description}</p>
                <p className="tiny muted" style={{ margin: 0 }}>
                  {q.topic} · {q.style} · hook: {q.hookType}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="vq-advice">
        <strong>Consiglio del bot</strong>
        {rec ? (
          <>
            <p className="tiny" style={{ margin: '4px 0' }}>
              {QUEUE_BOT} valuta la coda sulle performance dei video già pubblicati (tema, stile, hook) e consiglia:{' '}
              <b>«{rec.recommended.title}»</b>
            </p>
            <p className="tiny muted" style={{ margin: '0 0 6px' }}>{rec.reason}</p>
            <button type="button" className="vq-btn" onClick={ask} disabled={busy}>
              {busy ? 'Invio…' : 'Chiedi a Nicola su Telegram'}
            </button>
            <span className="tiny muted" style={{ marginLeft: 8 }}>Bottoni: ✅ Sì, approvo questo · 🔄 Altro dalla coda</span>
          </>
        ) : (
          <p className="tiny muted" style={{ margin: '4px 0 0' }}>
            Attivo appena c’è almeno 1 video in coda: il bot lo valuta e chiede a Nicola su Telegram, senza mai pubblicare da solo.
          </p>
        )}
        {note && <p className="tiny" style={{ margin: '6px 0 0' }}>{note}</p>}
      </div>
    </section>
  )
}
