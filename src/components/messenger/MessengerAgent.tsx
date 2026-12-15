import { useMemo, useState } from 'react'
import { BRANDS } from '../../data/brands'
import { formatWhen } from '../../lib/format'
import { brandAvgViews, targetReachLabel } from '../../lib/target-score'
import {
  getAllTelegramBrandBots,
  getTelegramChatId,
  TELEGRAM_BRAND_ORDER,
  telegramEnvReady,
} from '../../lib/telegram-env'

const LOOP_CARD_ORDER: BrandId[] = [PILOT_BRAND, ...TELEGRAM_BRAND_ORDER.filter((id) => id !== PILOT_BRAND)]
import {
  isBrandPaused,
  loopLabel,
  PAUSED_LABEL,
  PILOT_BRAND,
  PLATFORM_CHOICES,
  STANDBY_LABEL,
  BEAUTY_TIKTOK_ACCOUNT,
  PILOT_LOOP_LABEL,
} from '../../data/loop-scope'
import { useFactory } from '../../store/FactoryContext'
import { isCancelablePublication, recommendSmartSlot } from '../../lib/best-times'
import { formatBadge } from '../../lib/platform-formats'
import { formatScheduleIt } from '../../lib/telegram-api'
import type { BrandId, TelegramLogEntry } from '../../types'

type LoopStage = 'confirm' | 'platform' | 'timing'

function pendingForBrand(log: TelegramLogEntry[], brandId: BrandId): { videoId: string; stage: LoopStage } | null {
  const seen = new Set<string>()
  for (const e of log) {
    if (e.brandId !== brandId) continue
    if (seen.has(e.videoId)) continue
    seen.add(e.videoId)
    if (e.direction === 'outbound' && (e.action === 'summary' || e.action === 'cancel')) return null
    if (e.direction === 'outbound') return { videoId: e.videoId, stage: e.action === 'ask_timing' ? 'timing' : e.action === 'ask_platform' ? 'platform' : 'confirm' }
    if (e.direction === 'inbound') return null
  }
  return null
}

export function BrandLoopCard({ brandId }: { brandId: BrandId }) {
  const { state, sendTelegramDaily, telegramReply, telegramChoosePlatform, telegramChooseTiming, telegramCancelPublish } = useFactory()
  const [note, setNote] = useState('')
  const [sendMsg, setSendMsg] = useState('')
  const brand = BRANDS[brandId]
  const bot = useMemo(() => getAllTelegramBrandBots()[brandId], [brandId])
  const own = state.videos.filter((v) => v.brandId === brandId)
  const pending = pendingForBrand(state.telegramLog, brandId)
  const waiting = pending ? own.find((v) => v.id === pending.videoId) : undefined
  const stage = pending?.stage ?? 'confirm'
  const candidate = waiting ?? own.find((v) => v.status === 'in_review' || v.status === 'ready')
  const avg = brandAvgViews(brandId, state.videos)
  const settings = state.brandSettings[brandId]
  const paused = isBrandPaused(settings)
  const cancelable = own.find((v) => isCancelablePublication(v))
  const smartRec = stage === 'timing' && waiting ? recommendSmartSlot() : null

  async function sendDaily() {
    if (!candidate) return
    setSendMsg(await sendTelegramDaily(candidate.id))
  }

  async function replySi() {
    if (!waiting) return
    setSendMsg(await telegramReply('si', undefined, waiting.id))
  }

  async function chooseTikTok() {
    if (!waiting) return
    setSendMsg('Genero cover, caption e hashtag…')
    setSendMsg(await telegramChoosePlatform('tiktok', waiting.id))
  }

  async function chooseTiming(timing: 'best' | 'now') {
    if (!waiting) return
    setSendMsg('Genero cover 9:16, caption e hashtag…')
    setSendMsg(await telegramChooseTiming(timing, waiting.id))
  }

  async function cancelPublish(videoId: string) {
    setSendMsg(await telegramCancelPublish(videoId))
  }

  async function replyNo() {
    if (!waiting) return
    setSendMsg(await telegramReply('no', note, waiting.id))
    setNote('')
  }

  return (
    <div className="loop-card" style={{ borderTopColor: brand.accent, opacity: paused ? 0.75 : 1 }}>
      <div className="loop-card-head">
        <div>
          <strong>{brand.name}</strong>
          <p className="tiny muted" style={{ margin: 0 }}>
            Bot {bot.username}
          </p>
        </div>
        <span className={`conn-badge ${paused ? 'demo' : bot.status}`}>
          {paused ? PAUSED_LABEL : bot.status === 'connected' ? 'Connesso' : bot.status === 'demo' ? 'Demo' : 'Off'}
        </span>
      </div>
      <span className={'status-pill ' + (paused ? '' : waiting ? 'revision' : candidate ? 'ready' : '')}>
        {paused
          ? STANDBY_LABEL + ' · nessun messaggio video'
          : waiting
            ? stage === 'platform'
              ? 'In attesa scelta piattaforma'
              : 'In attesa risposta Telegram'
            : candidate
              ? 'Video candidato'
              : 'Nessun candidato'}
      </span>
      {!paused && (
        <p className="tiny muted" style={{ margin: 0 }}>
          {loopLabel(brandId, settings)}
        </p>
      )}
      {paused ? (
        <p className="tiny muted">Nessun video prodotto finché il brand non viene riattivato da Parametri (vincolo &gt; 0).</p>
      ) : candidate ? (
        <>
          <p className="loop-title">{candidate.title}</p>
          <p className="tiny muted">{targetReachLabel(candidate, avg)}</p>
        </>
      ) : (
        <p className="tiny muted">Nessun video in revisione/pronto: attendi Grok Bot.</p>
      )}
      {!paused && candidate && !waiting && (
        <div className="actions-row" style={{ flexWrap: 'wrap', gap: 6 }}>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!state.messenger.enabled}
            onClick={() => void sendDaily()}
          >
            Invia da {bot.username}
          </button>
        </div>
      )}
      {!paused && waiting && stage === 'confirm' && (
        <div className="messenger-pending">
          <p className="tiny">Step 1 · Ti va bene questo video per oggi?</p>
          <div className="actions-row" style={{ flexWrap: 'wrap', gap: 6 }}>
            <button type="button" className="btn btn-primary" onClick={() => void replySi()}>
              Sì
            </button>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Feedback se No"
              style={{ flex: 1, minWidth: 140 }}
            />
            <button type="button" className="btn btn-warn" onClick={() => void replyNo()}>
              No · Rifacimento
            </button>
          </div>
        </div>
      )}
      {!paused && waiting && stage === 'platform' && (
        <div className="messenger-pending">
          <p className="tiny">Step 2 · Dove vuoi pubblicare?</p>
          <div className="actions-row platform-pick" style={{ flexWrap: 'wrap', gap: 6 }}>
            {PLATFORM_CHOICES.map((p) =>
              p.connected ? (
                <button key={p.id} type="button" className="btn btn-primary" onClick={() => void chooseTikTok()}>
                  {p.label} ({p.account})
                </button>
              ) : (
                <button
                  key={p.id}
                  type="button"
                  className="btn btn-ghost platform-disabled"
                  disabled
                  aria-disabled="true"
                  title={'Non connesso · In arrivo · formato automatico ' + formatBadge(p.id)}
                >
                  {p.label} · Non connesso · In arrivo
                  <span className="fmt-badge">{formatBadge(p.id)}</span>
                </button>
              ),
            )}
          </div>
          <p className="tiny muted">Dopo TikTok scegli l’orario; cover, caption e hashtag si generano solo dopo la scelta dell’orario (Step 3).</p>
        </div>
      )}
      {!paused && waiting && stage === 'timing' && (
        <div className="messenger-pending">
          <p className="tiny">Step 2b · Quando vuoi pubblicare su TikTok ({BEAUTY_TIKTOK_ACCOUNT})?</p>
          <div className="timing-pick">
            <button type="button" className="btn btn-primary timing-btn" onClick={() => void chooseTiming('best')}>
              <strong>⭐ Pubblica nell'orario migliore</strong>
              <span className="tiny">
                {smartRec ? formatScheduleIt(smartRec.scheduledAt) + ' · ' + smartRec.modeLabel : ''}
              </span>
            </button>
            <button type="button" className="btn btn-ghost timing-btn" onClick={() => void chooseTiming('now')}>
              <strong>⚡ Pubblica ora</strong>
              <span className="tiny">Adesso · pubblicazione immediata</span>
            </button>
          </div>
          {smartRec && <p className="tiny muted">🧠 {smartRec.reason}</p>}
          <p className="tiny muted">Cover 9:16, caption e hashtag si generano solo dopo questa scelta (Step 3).</p>
        </div>
      )}
      {!paused && cancelable?.tiktokSchedule && (
        <div className="messenger-pending">
          <p className="tiny">
            Programmato su TikTok ({cancelable.tiktokSchedule.account}) · {formatWhen(cancelable.tiktokSchedule.scheduledAt)}
          </p>
          {cancelable.tiktokSchedule.slotReason && <p className="tiny muted">🧠 {cancelable.tiktokSchedule.slotReason}</p>}
          <button type="button" className="btn btn-warn" onClick={() => void cancelPublish(cancelable.id)}>
            ❌ Annulla pubblicazione
          </button>
        </div>
      )}
      {sendMsg && (
        <p className="tiny muted" style={{ marginTop: 6 }}>
          {sendMsg}
        </p>
      )}
    </div>
  )
}

export function MessengerAgent() {
  const { state, updateConnections, updateMessenger, setActiveTab } = useFactory()
  const tg = state.connections.telegram
  const chatId = getTelegramChatId() || tg.chatId
  const ready = telegramEnvReady()

  return (
    <div className="stack-gap">
      <section className="panel pad">
        <div className="section-head" style={{ padding: 0, marginBottom: 6 }}>
          <h2>Telegram · conferma giornaliera</h2>
          <span className={`conn-badge ${ready ? 'connected' : 'demo'}`}>
            {ready ? 'Connesso · 3 bot' : 'Demo / env incompleto'}
          </span>
        </div>
        <p className="muted" style={{ fontSize: '0.9rem', lineHeight: 1.45, maxWidth: 780 }}>
          Loop pilota attivo: <strong>{PILOT_LOOP_LABEL}</strong>. Alle <strong>{tg.sendTime}</strong> solo il bot{' '}
          <code>@beautysuite_cf_bot</code> scrive a Nicola (Chat ID <strong>{chatId || '—'}</strong>) con video, perché è stato creato e numeri recenti:{' '}
          <strong>1)</strong> Sì / No · <strong>2)</strong> solo dopo il Sì: <strong>Dove vuoi pubblicare?</strong> con TikTok{' '}
          (<code>@beautysuite01</code>) attivo e Instagram / Facebook <em>Non connesso</em> · <strong>3)</strong> solo dopo TikTok: cover,
          caption, hashtag e programmazione nello slot migliore, poi riepilogo su Telegram. Devology (<code>@devology_cf_bot</code>) e
          Manny Flow (<code>@maniflow_cf_bot</code>) restano in <strong>standby (0 video/giorno, espansione futura)</strong>. Credenziali in{' '}
          <button type="button" className="link-btn" onClick={() => setActiveTab('connections')}>
            Collegamenti
          </button>{' '}
          da <code>.env.local</code>.
        </p>
        <div className="settings-form" style={{ marginTop: 12 }}>
          <label>
            Orario invio giornaliero
            <input
              type="time"
              value={tg.sendTime}
              onChange={(e) => updateConnections({ telegram: { ...tg, sendTime: e.target.value } })}
            />
          </label>
          <label className="check-inline">
            <input
              type="checkbox"
              checked={state.messenger.enabled}
              onChange={(e) => updateMessenger({ enabled: e.target.checked, channel: 'telegram' })}
            />
            Loop giornaliero attivo
          </label>
        </div>
      </section>

      <section className="panel pad">
        <div className="section-head" style={{ padding: 0, marginBottom: 10 }}>
          <h3>Conferma per brand (1 messaggio / bot)</h3>
          <span className="demo-chip">Coda reale · solo supervisione</span>
        </div>
        <div className="loop-cards">
          {LOOP_CARD_ORDER.map((id) => (
            <BrandLoopCard key={id} brandId={id} />
          ))}
        </div>
      </section>

      <section className="panel pad">
        <h3>Log Telegram</h3>
        <div className="messenger-log">
          {state.telegramLog.length === 0 && <p className="tiny muted">Nessun messaggio ancora.</p>}
          {state.telegramLog.slice(0, 14).map((entry) => (
            <div key={entry.id} className={'messenger-log-row ' + entry.direction}>
              <span className="tiny muted">
                {formatWhen(entry.at)} · {BRANDS[entry.brandId].shortName} ·{' '}
                {getAllTelegramBrandBots()[entry.brandId].username} · {entry.direction}
                {entry.action ? ' · ' + entry.action : ''} · {entry.mode}
              </span>
              <pre>{entry.text}</pre>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
