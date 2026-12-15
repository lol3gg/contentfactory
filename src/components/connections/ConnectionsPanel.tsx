import { telegramEnvReady } from '../../lib/telegram-env'
import { BEAUTY_TIKTOK_ACCOUNT } from '../../data/loop-scope'
import { TelegramBotsPanel } from './TelegramBotsPanel'

/** Collegamenti semplici: nessun campo per chiavi/token API. */
export function ConnectionsPanel() {
  const tgReady = telegramEnvReady()

  return (
    <div className="stack-gap">
      <section className="panel pad conn-panel">
        <div className="section-head" style={{ padding: 0, marginBottom: 8 }}>
          <div>
            <h2>Telegram</h2>
            <p className="tiny muted">
              Configurato automaticamente · nessun token visibile. <code>@beautysuite_cf_bot</code> attivo,{' '}
              <code>@devology_cf_bot</code> e <code>@maniflow_cf_bot</code> pronti in standby.
            </p>
          </div>
          <span className={'conn-badge ' + (tgReady ? 'connected' : 'demo')}>{tgReady ? 'Connesso' : 'Da completare'}</span>
        </div>
        <TelegramBotsPanel />
      </section>

      <section className="panel pad">
        <h3 style={{ marginBottom: 10 }}>Canali di pubblicazione</h3>
        <div className="conn-cards">
          <div className="conn-card">
            <div className="section-head" style={{ padding: 0 }}>
              <strong>TikTok · {BEAUTY_TIKTOK_ACCOUNT}</strong>
              <span className="conn-badge connected">Connesso</span>
            </div>
            <p className="tiny muted">Usa la sessione browser già autenticata su {BEAUTY_TIKTOK_ACCOUNT}. Nessuna API key richiesta.</p>
          </div>
          <div className="conn-card conn-card-soon">
            <div className="section-head" style={{ padding: 0 }}>
              <strong>Instagram</strong>
              <span className="conn-badge off">In arrivo · Non connesso</span>
            </div>
            <p className="tiny muted">Collegamento in 1 clic (Meta Business Login / sessione guidata da Grok Bot) in arrivo.</p>
            <button type="button" className="btn btn-ghost" disabled aria-disabled="true">
              In arrivo
            </button>
          </div>
          <div className="conn-card conn-card-soon">
            <div className="section-head" style={{ padding: 0 }}>
              <strong>Facebook</strong>
              <span className="conn-badge off">In arrivo · Non connesso</span>
            </div>
            <p className="tiny muted">Collegamento in 1 clic (Meta Business Login / sessione guidata da Grok Bot) in arrivo.</p>
            <button type="button" className="btn btn-ghost" disabled aria-disabled="true">
              In arrivo
            </button>
          </div>
        </div>
      </section>
    </div>
  )
}
