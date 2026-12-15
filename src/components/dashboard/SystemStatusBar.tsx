import { useEffect, useState } from 'react'
import { firebaseConfigured } from '../../lib/firebase'
import { elevenlabsStatus } from '../../lib/elevenlabs-client'
import { workspaceSyncStatus } from '../../lib/firebase-status-client'
import { heygenStatus } from '../../lib/heygen-client'
import { refreshTelegramServerStatus } from '../../lib/telegram-client'
import { useFactory, type CloudSyncStatus } from '../../store/FactoryContext'

const RTDB_RULES_URL =
  'https://console.firebase.google.com/project/content-factory-46bfc/database/content-factory-46bfc-default-rtdb/rules'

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
  const { cloudSync, cloudSyncHint } = useFactory()
  const [eleven, setEleven] = useState(false)
  const [heygen, setHeygen] = useState<{ configured: boolean; live: boolean }>({
    configured: false,
    live: false,
  })
  const [tgReady, setTgReady] = useState(false)
  const [localApi, setLocalApi] = useState(false)
  const [fbServer, setFbServer] = useState(false)

  useEffect(() => {
    setLocalApi(import.meta.env.DEV)
    void elevenlabsStatus().then((s) => setEleven(s.configured))
    void heygenStatus().then(setHeygen)
    void workspaceSyncStatus().then((s) => setFbServer(s.admin))
    const refresh = () =>
      void refreshTelegramServerStatus().then((s) => setTgReady(Boolean(s.ready && s.chatConfigured)))
    refresh()
    const t = setInterval(() => {
      refresh()
      void elevenlabsStatus().then((s) => setEleven(s.configured))
      void heygenStatus().then(setHeygen)
      void workspaceSyncStatus().then((s) => setFbServer(s.admin))
    }, 60_000)
    return () => clearInterval(t)
  }, [])

  const fbConfigured = firebaseConfigured()
  const fbOk: boolean | 'warn' | 'off' =
    !fbConfigured ? 'off' : cloudSync === 'live' ? true : cloudSync === 'error' ? false : 'warn'

  const heygenOk: boolean | 'warn' | 'off' = !heygen.configured
    ? 'off'
    : heygen.live
      ? true
      : 'warn'
  const heygenLabel = !heygen.configured
    ? 'aggiungi API key'
    : heygen.live
      ? 'collegato'
      : 'chiave non valida'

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
        {localApi && <span className="tiny muted">API locale → proxy Vercel</span>}
      </div>
      <div className="cf-status-pills">
        <span className={pillClass(fbOk)} title="Firebase Realtime Database">
          Firebase ·{' '}
          {fbConfigured
            ? fbServer
              ? `${cloudLabel(cloudSync)} (server)`
              : cloudLabel(cloudSync)
            : 'non configurato'}
        </span>
        <span className={pillClass(eleven)} title="ElevenLabs TTS (server)">
          ElevenLabs · {eleven ? 'collegato' : 'mancante'}
        </span>
        <span className={pillClass(heygenOk)} title="HeyGen video avatar (server)">
          HeyGen · {heygenLabel}
        </span>
        <span className={pillClass(tgReady)} title="Bot Telegram (server)">
          Telegram · {tgReady ? 'live' : 'demo / env'}
        </span>
      </div>
      {fbConfigured && cloudSync === 'error' && !fbServer && (
        <p className="tiny cf-status-hint">
          {cloudSyncHint || 'Firebase sync fallito.'} Soluzione A:{' '}
          <a href={RTDB_RULES_URL} target="_blank" rel="noreferrer">
            pubblica regole RTDB
          </a>{' '}
          (<code>database.rules.json</code>). Soluzione B (consigliata): aggiungi{' '}
          <code>FIREBASE_SERVICE_ACCOUNT_JSON</code> su Vercel → sync via <code>/api/workspace</code> senza regole aperte.
        </p>
      )}
      {fbConfigured && !fbServer && cloudSync !== 'live' && cloudSync !== 'off' && (
        <p className="tiny cf-status-hint muted">
          HeyGen: imposta <code>HEYGEN_API_KEY</code> in Vercel (Settings → API HeyGen).
        </p>
      )}
    </section>
  )
}