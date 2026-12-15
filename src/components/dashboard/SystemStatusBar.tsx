import { useEffect, useState } from 'react'
import { elevenlabsStatus } from '../../lib/elevenlabs-client'
import { workspaceSyncStatus } from '../../lib/firebase-status-client'
import { heygenStatus } from '../../lib/heygen-client'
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
  const { cloudSync, cloudSyncHint } = useFactory()
  const [eleven, setEleven] = useState(false)
  const [heygen, setHeygen] = useState<{ configured: boolean; live: boolean }>({
    configured: false,
    live: false,
  })
  const [tgReady, setTgReady] = useState(false)
  const [localApi, setLocalApi] = useState(false)
  const [sbServer, setSbServer] = useState(false)

  useEffect(() => {
    setLocalApi(import.meta.env.DEV)
    void elevenlabsStatus().then((s) => setEleven(s.configured))
    void heygenStatus().then(setHeygen)
    void workspaceSyncStatus().then((s) => setSbServer(s.admin))
    const refresh = () =>
      void refreshTelegramServerStatus().then((s) => setTgReady(Boolean(s.ready && s.chatConfigured)))
    refresh()
    const t = setInterval(() => {
      refresh()
      void elevenlabsStatus().then((s) => setEleven(s.configured))
      void heygenStatus().then(setHeygen)
      void workspaceSyncStatus().then((s) => setSbServer(s.admin))
    }, 60_000)
    return () => clearInterval(t)
  }, [])

  const sbOk: boolean | 'warn' | 'off' =
    cloudSync === 'live' && sbServer
      ? true
      : cloudSync === 'error' || (cloudSync === 'live' && !sbServer)
        ? false
        : cloudSync === 'loading'
          ? 'warn'
          : 'off'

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
        <span className={pillClass(sbOk)} title="Supabase via /api/workspace (server)">
          Supabase · {sbServer ? `${cloudLabel(cloudSync)} (server)` : cloudLabel(cloudSync)}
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
      {cloudSync === 'error' && (
        <p className="tiny cf-status-hint">
          {cloudSyncHint || 'Sync fallito.'} Imposta <code>SUPABASE_URL</code> e{' '}
          <code>SUPABASE_SERVICE_ROLE_KEY</code> su Vercel. Nessun accesso diretto dal browser.
        </p>
      )}
    </section>
  )
}