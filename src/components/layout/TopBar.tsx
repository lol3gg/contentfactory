import { BrandSwitcher } from '../brand/BrandSwitcher'
import { BRANDS } from '../../data/brands'
import { loopLabel, PILOT_BRAND } from '../../data/loop-scope'
import { useFactory } from '../../store/FactoryContext'

const TITLES = {
  brand: {
    title: 'Hub Brand → Piattaforma',
    sub: 'Beauty / Maniflow / Devology separati · TikTok · Instagram · Facebook · recap storico',
  },
  personal: {
    title: 'Profilo Personale Nicola',
    sub: 'IG / Facebook / TikTok personali · video parlati e analitiche separate dai brand',
  },
  agents: {
    title: 'Sala Agenti',
    sub: 'Grok Bot lavora per te · approvi solo su Telegram (Sì / No) o scrivendo in chat',
  },
  messenger: {
    title: 'Telegram conferma',
    sub: 'Conferma giornaliera Sì / No via Telegram Bot · demo o API live',
  },
  connections: {
    title: 'Collegamenti',
    sub: 'Connessioni semplici · nessuna chiave API da inserire',
  },
  outreach: {
    title: 'Outreach Beauty Business Coach',
    sub: 'Modulo futuro — non ancora attivo',
  },
  rules: {
    title: 'Regole creative bloccate',
    sub: 'Stile 2D · lead-in 0,5s · nessun badge top-left — per i brand aziendali',
  },
} as const

export function TopBar() {
  const { state, cloudSync } = useFactory()
  const copy = TITLES[state.activeTab]
  const showBrand = state.activeTab === 'brand' || state.activeTab === 'agents' || state.activeTab === 'messenger'

  return (
    <header className="topbar">
      <div>
        <h1>{copy.title}</h1>
        <p className="sub">{copy.sub}</p>
      </div>
      <div className="topbar-actions">
        <span
          className="demo-chip"
          title="Devology e Manny Flow in pausa (espansione futura)"
          style={{ borderColor: BRANDS[PILOT_BRAND].accent }}
        >
          Loop pilota: {loopLabel(PILOT_BRAND, state.brandSettings[PILOT_BRAND])} · Devology e Manny Flow in standby
        </span>
        {cloudSync === 'live' && (
          <span className="demo-chip" title="Stato condiviso Firestore (PC + Vercel + Grok)">
            Cloud sync
          </span>
        )}
        {cloudSync === 'loading' && <span className="demo-chip">Sync Firebase…</span>}
        {cloudSync === 'error' && (
          <span className="demo-chip" title="Controlla .env Firebase e regole Firestore">
            Sync errore
          </span>
        )}
        <span className="demo-chip">Dati dimostrativi</span>
        {showBrand && <BrandSwitcher size="lg" />}
        {state.activeTab === 'personal' && <span className="demo-chip">Non mescolare con i brand</span>}
      </div>
    </header>
  )
}
