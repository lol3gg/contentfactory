import { PILOT_BRAND, PILOT_LOOP_LABEL, STANDBY_LABEL } from '../../data/loop-scope'
import { formatWhen } from '../../lib/format'
import { useFactory } from '../../store/FactoryContext'
import type { BrandId } from '../../types'
import { IdeaChat } from '../ideas/IdeaChat'
import { BrandDashboardOverview } from '../brand/BrandDashboardOverview'
import { BrandLoopCard } from '../messenger/MessengerAgent'

const ROOM: BrandId[] = [PILOT_BRAND, 'manny-flow', 'devology']

/** Sala Agenti: vista unica e semplice. Grok Bot produce e pubblica, Nicola approva su Telegram. */
export function SalaAgenti() {
  const { state } = useFactory()
  const own = state.videos.filter((v) => v.brandId === PILOT_BRAND)
  const inReview = own.filter((v) => v.status === 'in_review' || v.status === 'revision').length
  const scheduled = own.filter((v) => v.platforms.tiktok.status === 'scheduled')
  const published = own.filter((v) => v.status === 'published').length
  const last = own.find((v) => v.tiktokSchedule)

  return (
    <div className="stack-gap sala-agenti">
      <BrandDashboardOverview />
      <section className="panel pad sala-banner">
        <h2>Non devi gestire nulla a mano</h2>
        <p className="muted">
          Grok Bot crea, prepara e programma i video. Tu approvi solo su Telegram con <strong>Sì</strong> / <strong>No</strong>{' '}
          (o scrivendo qui sotto in chat). Loop attivo: <strong>{PILOT_LOOP_LABEL}</strong>.
        </p>
        <div className="sala-stats">
          <span className="status-pill revision">In attesa di te: {inReview}</span>
          <span className="status-pill ready">Programmati TikTok: {scheduled.length}</span>
          <span className="status-pill">Pubblicati: {published}</span>
          <span className="tiny muted">
            {scheduled[0]?.platforms.tiktok.datetime
              ? 'Prossimo slot: ' + formatWhen(scheduled[0].platforms.tiktok.datetime)
              : 'Nessuna pubblicazione programmata'}
          </span>
        </div>
      </section>

      <section className="panel pad">
        <div className="section-head" style={{ padding: 0, marginBottom: 10 }}>
          <h3>I 3 agenti brand · conferma Telegram in 3 step</h3>
          <span className="demo-chip">1 Sì/No → 2 Dove pubblicare → 3 Cover + caption + TikTok</span>
        </div>
        <div className="loop-cards">
          {ROOM.map((id) => (
            <BrandLoopCard key={id} brandId={id} />
          ))}
        </div>
        <p className="tiny muted" style={{ marginTop: 8 }}>
          Manny Flow e Devology: {STANDBY_LABEL}.
        </p>
      </section>

      {last?.tiktokSchedule && (
        <section className="panel pad">
          <h3>Ultimo recap · {last.title}</h3>
          <div className="tt-schedule-body">
            {last.tiktokSchedule.coverDataUrl && (
              <img className="tt-cover" src={last.tiktokSchedule.coverDataUrl} alt={'Cover ' + last.title} />
            )}
            <div>
              <p className="tiny muted">
                {last.tiktokSchedule.account} · {formatWhen(last.tiktokSchedule.scheduledAt)}
              </p>
              <div className="tag-row">
                {last.tiktokSchedule.hashtags.map((h) => (
                  <span key={h} className="tag">
                    {h}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      <IdeaChat />
    </div>
  )
}
