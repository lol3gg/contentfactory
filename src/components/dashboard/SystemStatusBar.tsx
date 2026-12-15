import { useEffect, useState } from 'react'
import { firebaseConfigured } from '../../lib/firebase'
import { elevenlabsStatus } from '../../lib/elevenlabs-client'
import { refreshTelegramServerStatus } from '../../lib/telegram-client'
import { useFactory, type CloudSyncStatus } from '../../store/FactoryContext'

function cloudLabel(s: CloudSyncStatus): string {
  if (s === 'live') return 'Sync attivo'
  if (s === 'loading') return 'Sync…'
  if (s === 'error') return 'Sync errore'
  return 'Sync off'
}

function pillClass(ok: boolean | 'warn' | 'off'): string {
  if (ok === true) return 'cf-pill cf-pill-ok'
  if (ok === 'warn') return 'cf-pill cf-pill-warn'
  if (ok === 'off') return 'cf-pill cf-pill-off'
  return 'cf-pill cf-pill-bad'
}

export function SystemStatusBar() {
  const { cloudSync } = useFactory()
  const [eleven, setEleven] = useState(false)
  const [tgReady, setTgReady] = useState(false)

  useEffect(() => {
    void elevenlabsStatus().then((s) => setEleven(s.configured))
    const refresh = () =>
      void refreshTelegramServerStatus().then((s) => setTgReady(Boolean(s.ready && s.chatConfigured)))
    refresh()
    const t = setInterval(refresh, 60_000)
    return () => clearInterval(t)
  }, [])

  const fbConfigured = firebaseConfigured()
  const fbOk: boolean | 'warn' | 'off' =
    !fbConfigured ? 'off' : cloudSync === 'live' ? true : cloudSync === 'error' ? false : 'warn'

  return (
    <section className="cf-status-bar panel pad" aria-label="Stato servizi">
      <div className="cf-status-row">
        <span className="cf-status-title">
          Online <span className="cf-build-tag">· build {__CF_BUILD_ID__}</span>
        </span>
        <a
          className="cf-status-link tiny"
          href="https://contentfactory-iota.vercel.app"
          target="_blank"
          rel="noreferrer"
        >
          contentfactory-iota.vercel.app
        </a>
      </div>
      <div className="cf-status-pills">
        <span className={pillClass(fbOk)} title="Firebase Realtime Database">
          Firebase · {fbConfigured ? cloudLabel(cloudSync) : 'non configurato'}
        </span>
        <span className={pillClass(eleven)} title="ElevenLabs TTS (server)">
          ElevenLabs · {eleven ? 'collegato' : 'mancante'}
        </span>
        <span className={pillClass(tgReady)} title="Bot Telegram (server)">
          Telegram · {tgReady ? 'live' : 'demo / env'}
        </span>
      </div>
      {fbConfigured && cloudSync === 'error' && (
        <p className="tiny cf-status-hint">
          Se Firebase resta in errore, pubblica le regole RTDB: <code>firebase deploy --only database</code> (progetto
          content-factory-46bfc).
        </p>
      )}
    </section>
  )
}